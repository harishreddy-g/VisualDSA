import { signature, nativeType } from '../../../shared/practice/signatures.mjs';

// Send only argument values to the compiler sandbox. Neither the expected answers
// nor the private fixtures are interpolated into generated source.
function lines(type, value) {
  if (type === 'matrix' || type.endsWith('[]')) {
    const element = type === 'matrix' ? 'int[]' : type.slice(0,-2);
    return [String(value.length), ...value.flatMap(v => lines(element, v))];
  }
  if (type === 'json') return [JSON.stringify(value)];
  if (type === 'bool') return [value ? '1' : '0'];
  return [String(value)];
}

function readArgs(sig, language, measure) {
  const java = language === 'Java';
  const c = language === 'C';
  const cpp = language === 'C++';
  const reads = {
    Java: { int: 'Integer.parseInt(in.readLine())', long: 'Long.parseLong(in.readLine())', text: 'in.readLine()', char: 'in.readLine().charAt(0)' },
    'C#': { int: 'int.Parse(Console.ReadLine())', long: 'long.Parse(Console.ReadLine())', text: 'Console.ReadLine()', char: 'Console.ReadLine()[0]' },
    C: { int: 'atoi(vdLine())', long: 'atoll(vdLine())', text: 'vdLine()', char: 'vdLine()[0]' },
    'C++': { int: 'stoi(vdLine())', long: 'stoll(vdLine())', text: 'vdLine()', char: 'vdLine()[0]' },
  }[language];
  const call = [];
  const code = [];
  function init(type, variable, depth) {
    const array = type.endsWith('[]') || type === 'matrix';
    const kind = nativeType(type, language);
    if (!array) {
      const value = type === 'bool' ? reads.int + ' != 0' : reads[type] || reads.text;
      code.push(variable + ' = ' + value + ';');
      return;
    }
    const base = type === 'matrix' ? 'int[]' : type.slice(0,-2);
    const n = 'size' + depth;
    const i = 'i' + depth;
    code.push('int ' + n + ' = ' + reads.int + ';');
    if (cpp) code.push(variable + '.resize(' + n + ');');
    else if (c) code.push(variable + ' = (' + kind + ')calloc(' + n + '+1,sizeof(*' + variable + '));');
    else code.push(variable + ' = new ' + (type === 'matrix' ? 'int' : nativeType(base, language)) + '[' + n + ']' + (type === 'matrix' ? '[]' : '') + ';');
    code.push('for(int ' + i + '=0;' + i + '<' + n + ';++' + i + '){');
    init(base, variable + '[' + i + ']', depth + 1);
    code.push('}');
  }
  sig.args.forEach(({ type }, j) => {
    const variable = 'arg' + j;
    code.push(nativeType(type, language) + ' ' + variable + ';');
    init(type, variable, j * 2);
    call.push(variable);
    if (c && type.endsWith('[]')) call.push('size' + j * 2);
  });
  if (c && sig.output.endsWith('[]')) {
    code.push('int resultSize=0;');
    call.push('&resultSize');
  }
  const receiver = c ? '' : cpp ? 'Solution().' : 'new Solution().';
  const result = sig.output === 'void' ? '' : nativeType(sig.output, language) + ' answer = ';
  const timer = {
    Java: ['long vdTime=System.nanoTime();','System.err.println("@vdms:"+(System.nanoTime()-vdTime)/1000000.0);'],
    'C#': ['var vdTime=System.Diagnostics.Stopwatch.StartNew();','Console.Error.WriteLine("@vdms:"+vdTime.Elapsed.TotalMilliseconds.ToString(System.Globalization.CultureInfo.InvariantCulture));'],
    C: ['struct timespec vdA,vdB;clock_gettime(CLOCK_MONOTONIC,&vdA);','clock_gettime(CLOCK_MONOTONIC,&vdB);fprintf(stderr,"@vdms:%.9f\\n",(vdB.tv_sec-vdA.tv_sec)*1000.0+(vdB.tv_nsec-vdA.tv_nsec)/1e6);'],
    'C++': ['auto vdTime=std::chrono::steady_clock::now();','cerr<<"@vdms:"<<std::chrono::duration<double,std::milli>(std::chrono::steady_clock::now()-vdTime).count()<<endl;'],
  }[language];
  if (measure) code.push(timer[0]);
  code.push(result + receiver + sig.name + '(' + call.join(',') + ');');
  if (measure) code.push(timer[1]);
  const variable = sig.output === 'void' ? 'arg0' : 'answer';
  const output = sig.output === 'void' ? 'char[]' : sig.output;
  const array = output.endsWith('[]');
  const type = array ? output.slice(0,-2) : output;
  const length = c ? (sig.output === 'void' ? 'size0' : 'resultSize') : variable + (cpp ? '.size()' : java ? '.length' : '.Length');
  const print = (expr, format = 'd') => {
    if (c) return 'printf("\\n@vd:%' + format + '", ' + expr + ');';
    if (cpp) return 'cout << "\\n@vd:" << (' + expr + ');';
    return (java ? 'System.out.print' : 'Console.Write') + '("\\n@vd:" + (' + expr + '));';
  };
  if (array) {
    code.push(print(cpp ? '(int)' + length : length));
    code.push('for(int j=0;j<' + length + ';j++){');
  }
  const item = array ? variable + '[j]' : variable;
  code.push(print(type === 'bool' ? item + ' ? 1 : 0' : item, type === 'json' || type === 'text' ? 's' : type === 'char' ? 'c' : type === 'long' ? 'lld' : 'd'));
  if (array) code.push('}');
  code.push(c ? 'puts("");' : cpp ? 'cout << endl;' : java ? 'System.out.println();' : 'Console.WriteLine();');
  return code.join('\n');
}

export function nativeRequest(language, problem, code, tests, measure=false) {
  const sig = signature(problem, language);
  if (!sig) throw new Error('Missing function signature.');
  const stdin = tests.flatMap(({ input }) => sig.args.flatMap(({ name, type }) => lines(type, input[name]))).join('\n') + '\n';
  const count = tests.length;
  const checkpoint = {
    Java: 'System.err.println("@vdcase:" + vdCase);',
    'C#': 'Console.Error.WriteLine("@vdcase:" + vdCase);',
    C: 'fprintf(stderr,"@vdcase:%d\\n",vdCase);',
    'C++': 'cerr << "@vdcase:" << vdCase << endl;',
  };
  const memory = {
    Java: 'System.err.println("@vdmem:"+(Runtime.getRuntime().totalMemory()-Runtime.getRuntime().freeMemory()));',
    'C#': 'Console.Error.WriteLine("@vdmem:"+System.GC.GetTotalMemory(false));',
    C: 'struct rusage vdUsage; if (getrusage(RUSAGE_SELF,&vdUsage)==0) fprintf(stderr,"@vdmem:%ld\\n", vdUsage.ru_maxrss*1024L);',
    'C++': 'struct rusage vdUsage; if (getrusage(RUSAGE_SELF,&vdUsage)==0) cerr<<"@vdmem:"<<vdUsage.ru_maxrss*1024L<<endl;',
  };
  const loop = 'for(int vdCase=0; vdCase<' + count + '; ++vdCase){\n' + checkpoint[language] + '\n' +
    readArgs(sig, language, measure) + '\n}' + (measure ? '\n'+memory[language] : '');
  const wrappers = {
    Java: '\nclass VdChecks { static void run() throws Exception {\njava.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(System.in));\n' + loop + '\n}}',
    'C#': '\nclass Program { static void Main() {\n' + loop + '\n}}',
    C: '\nstatic char* vdLine(void){char *s=NULL;size_t n=0;long len=getline(&s,&n,stdin);if(len<0)exit(1);if(len&&s[len-1]==10)s[len-1]=0;return s;}\nint main(void){\n' + loop + '\nreturn 0;}',
    'C++': '\nstatic string vdLine(){string s;getline(cin,s);return s;}\nint main(){\n' + loop + '\nreturn 0;}',
  };
  // Java's single-source launcher runs the first class, even if another class
  // has main(). Keep imports above the entry point and the student's line numbers intact.
  if (language === 'Java') {
    const header = code.match(/^(?:\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/|import\s+[^;]+;)*/)[0];
    const main = 'class Main { public static void main(String[] args) throws Exception { VdChecks.run(); } } ';
    return { content: header + main + code.slice(header.length) + wrappers.Java, stdin, output: sig.output };
  }
  const prelude = { C: '#define _POSIX_C_SOURCE 200809L\n#include <stdio.h>\n#include <stdlib.h>\n#include <stdbool.h>\n#include <time.h>\n#include <sys/resource.h>\n#line 1 "solution.c"', 'C++': '#include <iostream>\n#include <chrono>\n#include <sys/resource.h>\n#include <vector>\nusing namespace std;\n#line 1 "solution.cpp"', 'C#': (/using\s+System\s*;/.test(code) ? '' : 'using System;\n') + '#line 1 "Solution.cs"' };
  return { content: prelude[language] + '\n' + code + '\n' + wrappers[language], stdin, output: sig.output };
}

export function nativeResults(stdout, output, count) {
  const values = stdout.split(/\r?\n/).filter(s => s.startsWith('@vd:')).map(s => s.slice(4));
  let cursor = 0;
  function read(type) {
    const value = values[cursor++];
    if (value === undefined) throw new Error('Missing output.');
    if (type.endsWith('[]')) {
      const length = Number(value);
      if (!Number.isInteger(length) || length < 0 || length > values.length - cursor) throw new Error('Invalid result length.');
      return Array.from({ length }, () => read(type.slice(0,-2)));
    }
    if (type === 'json') return JSON.parse(value);
    if (type === 'bool') return value === '1';
    if (type === 'int' || type === 'long') return Number(value);
    return value;
  }
  const outputs = Array.from({ length: count }, () => ({ actual: read(output === 'void' ? 'char[]' : output) }));
  if (cursor !== values.length) throw new Error('Unexpected output.');
  return { outputs };
}
