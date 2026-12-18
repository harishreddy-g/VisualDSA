import { validReplayEdit } from '../../../shared/replayEdit.mjs';
import Parser from 'web-tree-sitter';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const grammars = { Java: 'java', 'C#': 'c_sharp', C: 'c', 'C++': 'cpp' };
const languages = new Map();
let ready;
async function parse(language, code) {
  await (ready ??= Parser.init());
  if (!languages.has(language)) {
    const path = require.resolve('tree-sitter-wasms/out/tree-sitter-' + grammars[language] + '.wasm');
    languages.set(language, Parser.Language.load(path));
  }
  const parser = new Parser();
  try {
    parser.setLanguage(await languages.get(language));
    return parser.parse(code);
  } finally {
    parser.delete();
  }
}

// Send a bounded, separate stream of snapshots. Only public, single-input
// replays use this instrumentation. Student code runs in Piston.
const helpers = {
  Java: String.raw`
class VdTrace {
  public static int step=0, depth=0;
  static int left=7200;
  static void hit(int line,Object... pairs){
    if(left<=0)return;
    StringBuilder s=new StringBuilder("@vdstep:"+line);
    for(int i=0;i<pairs.length;i+=2){
      Object v=pairs[i+1];
      String t=java.util.Arrays.deepToString(new Object[]{v}).replace(", ",",");
      t=t.substring(1,t.length()-1);
      s.append("\t").append(pairs[i]).append("=").append(t.substring(0,Math.min(t.length(),96)).replaceAll("[\\t\\r\\n]"," "));
    }
    if((left-=s.length()+1)>=0)System.err.println(s);
  }
}`,
  'C#': String.raw`
class VdTrace {
  public static int step=0, depth=0;
  static int left=7200;
  public static void hit(int line,params object[] pairs){
    if(left<=0)return;
    string s="@vdstep:"+line;
    for(int i=0;i<pairs.Length;i+=2){
      object v=pairs[i+1];
      string t=v==null?"null":v.ToString();
      if(v is System.Collections.IEnumerable && !(v is string)){
        var items=new System.Collections.Generic.List<string>();
        foreach(object item in (System.Collections.IEnumerable)v){ items.Add(""+item); if(items.Count==16)break; }
        t="["+string.Join(",",items)+"]";
      }
      s+="\t"+pairs[i]+"="+t.Substring(0,System.Math.Min(96,t.Length)).Replace('\n',' ').Replace('\r',' ').Replace('\t',' ');
    }
    if((left-=s.Length+1)>=0)System.Console.Error.WriteLine(s);
  }
}`,
  C: String.raw`
#include <stdio.h>
static int vdLeft=7200, vdStep=0, vdDepth=0;
static void vdLeave(int* guard){vdDepth--;}
static void vdStart(int line){vdLeft-=fprintf(stderr,"@vdstep:%d\t@depth=%d",line,vdDepth);}
static void vdNumber(const char* name,long long v){vdLeft-=fprintf(stderr,"\t%s=%lld",name,v);}
static void vdPosition(const char* name,const int* p,const char* array,const int* a,int n){
  if(p&&a) for(int i=0;i<n&&i<16;i++){
    if(p==a+i){vdLeft-=fprintf(stderr,"\t%s=%s[%d]",name,array,i);return;}
  }
  vdLeft-=fprintf(stderr,"\t%s=%s",name,p?"pointer":"null");
}
static void vdVector(const char* name,const int* a,int n){
  vdLeft-=fprintf(stderr,"\t%s=[",name);
  for(int i=0;i<n&&i<16;i++)vdLeft-=fprintf(stderr,"%s%d",i?",":"",a[i]);
  vdLeft-=fprintf(stderr,"]");
}
`,
  'C++': String.raw`
#include <sstream>
#include <vector>
#include <iostream>
static int vdLeft=7200, vdStep=0, vdDepth=0;
static void vdLeave(int* guard){vdDepth--;}
template<class T> std::string vdValue(T* p,int){return p?"pointer":"null";}
template<class T> auto vdValue(const T& x,int)->decltype(std::declval<std::ostringstream&>()<<x,std::string()){
  std::ostringstream s;s<<x;return s.str().substr(0,96);
}
template<class T> std::string vdValue(const T&,...){return "?";}
template<class T> std::string vdValue(const std::vector<T>& xs,int){
  std::string s="[";
  for(size_t i=0;i<xs.size()&&i<16;i++)s+=(i?",":"")+vdValue(xs[i],0);
  return s+"]";
}
static void vdPrint(const std::string& s){std::cerr<<s;vdLeft-=s.size();}
`,
};

const blocks = new Set(['block', 'compound_statement']);
const declarations = new Set([
  'local_variable_declaration',
  'local_declaration_statement',
  'variable_declaration',
  'declaration',
]);
function bindings(node, scope) {
  if (!node) return;
  const parameter = ['parameter', 'parameter_declaration', 'formal_parameter'].includes(node.type);
  if (node.type === 'local_declaration_statement') return bindings(node.firstNamedChild, scope);
  if (!parameter && !declarations.has(node.type)) return;
  const type = node.childForFieldName('type')?.text;
  const fields = parameter
    ? [node]
    : node.namedChildren.filter((d) => ['variable_declarator', 'init_declarator'].includes(d.type));
  for (const d of fields) {
    const decl = d.childForFieldName('declarator');
    const name =
      d.childForFieldName('name')?.text || decl?.text.replace(/^[*&\s]+/, '') || d.firstNamedChild?.text;
    if (!/^[a-zA-Z_]\w*$/.test(name) || (!parameter && !d.text.includes('='))) continue;
    const pointer = decl?.text.match(/\*/g)?.length || 0;
    const editable = /^(?:int|long|long long)$/.test(type) && !pointer &&
      !/\b(?:const|final|readonly|in|ref|out)\b/.test(node.text) && !/Size$/.test(name);
    scope.set(name, { type, pointer, parameter, editable });
  }
}

function snapshot(language, line, scope, edit) {
  const fields = [...scope].slice(-12);
  const writable = fields.filter(([, info]) => info.editable).map(([name]) => name);
  const names = writable.join(',');
  const marker = names ? '\\t@edit=' + names : '';
  const counter = language === 'Java' || language === 'C#' ? 'VdTrace.step' : 'vdStep';
  const update = edit && writable.includes(edit.name) ? 'if(' + counter + '==' + edit.step + '){' + edit.name + '=' + edit.value + ';}' : '';
  const prefix = edit ? update + counter + '++;' : '';
  if (language === 'C') {
    const print = fields.map(([name, { type, pointer, parameter }]) => {
      if (pointer > 1) return '';
      if (pointer) {
        if (parameter && type === 'int' && scope.has(name + 'Size'))
          return 'vdVector("' + name + '",' + name + ',' + name + 'Size);';
        if (!parameter && type === 'int') {
          const array=fields.find(([key,meta])=>meta.parameter&&meta.type==='int'&&meta.pointer===1&&scope.has(key+'Size'))?.[0];
          if(array) return 'vdPosition("'+name+'",'+name+',"'+array+'",'+array+','+array+'Size);';
        }
        if (parameter && type === 'char' && scope.has(name + 'Size'))
          return 'vdLeft-=fprintf(stderr,"\\t' + name + '=%.*s",' + name + 'Size<0?0:(' + name + 'Size>64?64:' + name + 'Size),' + name + ');';
        if (parameter && type === 'char') return 'vdLeft-=fprintf(stderr,"\\t' + name + '=%.64s",' + name + ');';
        return 'vdLeft-=fprintf(stderr,"\\t' + name + '=%s",' + name + '?"pointer":"null");';
      }
      return /^(?:int|short|bool|_Bool|char|long|long long|unsigned|size_t)$/.test(type)
        ? 'vdNumber("' + name + '",' + name + ');'
        : '';
    });
    return prefix + 'if(vdLeft>0){vdStart(' + line + ');' + (names ? 'vdLeft-=fprintf(stderr,"' + marker + '");' : '') + print.join('') + 'fputc(10,stderr);vdLeft--;}';
  }
  if (language === 'C++') {
    const print = fields.map(([name]) => 'vdPrint("\\t' + name + '="+vdValue(' + name + ',0));');
    return prefix + 'if(vdLeft>0){vdPrint("@vdstep:' + line + marker + '\\t@depth="+std::to_string(vdDepth));' + print.join('') + 'vdPrint("\\n");}';
  }
  return prefix + 'VdTrace.hit(' + line + ',"@depth",VdTrace.depth' + (names ? ',"@edit","' + names + '"' : '') + fields.map(([name]) => ',"' + name + '",' + name).join('') + ');';
}

export async function instrumentNative(language, code, fn, edit) {
  if (edit !== undefined && !validReplayEdit(edit)) throw Error('Invalid replay edit.');
  const tree = await parse(language, code);
  const edits = [];
  let work = 0;
  function insert(offset, text) {
    work += text.length;
    if (work > 120000) throw Error('Replay is too large.');
    edits.push([offset, text]);
  }
  function visit(node, outer, depth = 0) {
    if (depth > 96) throw Error('Replay is too deeply nested.');
    const scope = new Map(outer);
    if (blocks.has(node.type)) {
      for (const child of node.namedChildren) {
        if (/comment|preproc/.test(child.type)) continue;
        insert(child.startIndex, snapshot(language, child.startPosition.row + 1, scope, edit));
        visit(child, scope, depth + 1);
        bindings(child, scope);
      }
      return;
    }
    if (!node.type.endsWith('_statement')) return;
    if (node.type === 'for_statement')
      bindings(node.childForFieldName('initializer') || node.childForFieldName('init'), scope);
    for (const child of node.namedChildren) {
      if (blocks.has(child.type)) visit(child, scope, depth + 1);
      else if (child.type.endsWith('_statement') && !declarations.has(child.type)) {
        insert(child.startIndex, '{' + snapshot(language, child.startPosition.row + 1, scope, edit));
        insert(child.endIndex, '}');
        visit(child, scope, depth + 1);
      }
    }
  }
  try {
    for (const method of tree.rootNode.descendantsOfType(['function_definition', 'method_declaration'])) {
      const decl = method.childForFieldName('declarator') || method;
      const name = decl.childForFieldName('name') || decl.descendantsOfType(['identifier', 'field_identifier'])[0];
      if (name?.text !== fn) continue;
      const params = decl.childForFieldName('parameters') || decl.descendantsOfType('parameter_list')[0];
      const scope = new Map();
      params?.namedChildren.forEach((p) => bindings(p, scope));
      const body = method.childForFieldName('body');
      if (body && blocks.has(body.type)) {
        const managed = language === 'Java' || language === 'C#';
        insert(body.endIndex-1,managed?'}finally{VdTrace.depth--;}':'');
        const before = edits.length;
        visit(body, scope);
        // Empty void starters still have observable arguments at method exit.
        if (edits.length === before) insert(body.endIndex - 1, snapshot(language, body.endPosition.row + 1, scope, edit));
        // The cleanup guard follows returns through recursive calls, including early exits.
        insert(body.startIndex+1,managed?'VdTrace.depth++;try{':'int vdGuard __attribute__((cleanup(vdLeave)))=++vdDepth;');
      }
    }
  } finally {
    tree.delete();
  }
  if (!edits.length) throw Error('Use a method with a block body for replay.');
  for (const [index, text] of edits.sort((a, b) => b[0] - a[0]))
    code = code.slice(0, index) + text + code.slice(index);
  return language === 'Java' || language === 'C#'
    ? code + '\n' + helpers[language]
    : helpers[language] + '\n' + code;
}

export function readSnapshots(stderr) {
  return String(stderr || '')
    .split(/\r?\n/)
    .filter((s) => /^@vdstep:\d+(\t|$)/.test(s))
    .slice(0, 160)
    .map((s) => {
      const [line, ...pairs] = s.slice(8).split('\t');
      const values = Object.fromEntries(
        pairs
          .filter((x) => /^\w+=/.test(x))
          .slice(0, 16)
          .map((x) => {
            const i = x.indexOf('=');
            return [x.slice(0, i), x.slice(i + 1, i + 241)];
          }),
      );
      const editable = (pairs.find(x => x.startsWith('@edit='))?.slice(6) || '').split(',')
        .filter(name => /^[a-zA-Z_]\w{0,79}$/.test(name) && /^-?\d+$/.test(values[name]));
      const depth=Number(pairs.find(x=>x.startsWith('@depth='))?.slice(7));
      return { line: Number(line), values, editable, ...(Number.isInteger(depth)&&depth>0&&depth<=1000&&{depth}) };
    });
}
