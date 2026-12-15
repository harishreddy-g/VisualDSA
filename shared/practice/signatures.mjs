export const languages = ['JavaScript', 'Python', 'Java', 'C', 'C++', 'C#'];
export const compiled = languages.slice(2);

const legacy = {
  'maximum-subarray': [{ nums: [1] }, 1],
  'climbing-stairs': [{ n: 2 }, 2],
  'fibonacci-number': [{ n: 0 }, 0],
  'single-number': [{ nums: [1] }, 1],
  'reverse-string': [{ s: ['a'] }, ['a']],
  'longest-common-prefix': [{ strs: ['ab'] }, 'ab'],
};

// The catalog uses JSON for heterogeneous records and null-bearing arrays.
// All simple vectors and scalars have native signatures, including C buffer lengths.
function typeOf(value) {
  if (typeof value === 'string') return 'text';
  if (typeof value === 'boolean') return 'bool';
  if (Number.isInteger(value)) return 'int';
  if (Array.isArray(value) && value.length) {
    const base = typeOf(value[0]);
    if (['int', 'bool', 'text'].includes(base) && value.every(item => typeOf(item) === base)) return base + '[]';
    if (base === 'int[]' && value.every(Array.isArray)) return 'matrix';
  }
  return 'json';
}

const specialResults = new Set(['first-repeated-value', 'invert-binary-tree', 'stack-commands', 'queue-commands',
  'minimum-stack-queries', 'circular-next-greater', 'bounded-queue-commands', 'rank-scoreboard', 'merge-overlapping-intervals']);

export function signature(problem, language) {
  if (!compiled.includes(language) || !/^[A-Za-z_]\w*$/.test(problem.functionName || '')) return null;
  const slug = problem.slug;
  const sample = problem.publicCases?.[0] || problem.testCases?.[0];
  const [input, expected] = legacy[slug] || [sample?.input, sample?.expected];
  if (!input || !Object.keys(input).every(k => /^[a-zA-Z_]\w*$/.test(k))) return null;
  const args = Object.entries(input).map(([name, value]) => {
    let type = typeOf(value);
    if (['root','commands','tokens','rows'].includes(name)) type = 'json';
    if (name === 'graph') type = 'matrix';
    if (type === 'matrix' && language === 'C') type = 'json';
    if (slug === 'integer-square-root') type = 'long';
    if (slug === 'reverse-string') type = 'char[]';
    return { name, type };
  });
  if (problem.adaptation) {
    const changes = {
      'two-sum':['int[]','int','int','bool'], 'binary-search':['int'], 'linear-search':['int[]'],
      'sort-an-array':['int[]'], 'valid-palindrome':['bool'], 'valid-parentheses':['int'],
      'minimum-bracket-insertions':['int'], 'merge-two-sorted-lists':['int[]'], 'number-of-islands':['int'],
      'invert-binary-tree':['int[]'], 'trie-queries':['int[]'], 'stack-commands':['int[]'], 'queue-commands':['int[]'],
    };
    const types=changes[slug];
    if (types) {
      const output=types[problem.adaptation.index];
      return typeof output==='string' ? { args, output, name:'adapt' } : null;
    }
    if (problem.adaptation.index===0) return {args,output:'int',name:'adapt'};
    const output=signature({ ...problem, adaptation:null },language).output;
    return { args:[...args,{name:'candidate',type:output==='void'?'char[]':output}], output:'bool', name:'adapt' };
  }
  const output = slug === 'count-sort-inversions' ? 'long' : specialResults.has(slug) ? 'json' : typeOf(expected);
  return { args, output: slug === 'reverse-string' ? 'void' : output, name: problem.functionName };
}

export function nativeType(type, lang) {
  if (type === 'matrix') return lang === 'C++' ? 'vector<vector<int>>' : 'int[][]';
  if (type.endsWith('[]')) {
    const element = nativeType(type.slice(0,-2), lang);
    return lang === 'C++' ? 'vector<' + element + '>' : element + (lang === 'C' ? '*' : '[]');
  }
  if (type === 'json' || type === 'text') return ({ Java: 'String', C: 'char*' })[lang] || 'string';
  if (type === 'bool' && lang === 'Java') return 'boolean';
  if (type === 'long' && ['C','C++'].includes(lang)) return 'long long';
  return type;
}

const imports = {
  Java: 'import java.util.*;',
  'C#': 'using System;\nusing System.Collections.Generic;\nusing System.Linq;',
  'C++': '#include <bits/stdc++.h>\nusing namespace std;',
  C: '#include <stdlib.h>\n#include <stdbool.h>\n#include <string.h>\n#include <stdio.h>',
};

export function nativeStarter(problem, lang) {
  const sig = signature(problem, lang);
  if (!sig) return null;
  const { args, output, name } = sig;
  const c = lang === 'C';
  const params = args.flatMap(({ name, type }) => {
    const vector = type.endsWith('[]');
    const decl = nativeType(type, lang) + (lang === 'C++' && (vector || type === 'matrix') ? '& ' : ' ') + name;
    return c && vector ? [decl, 'int ' + name + 'Size'] : [decl];
  });
  const comments = [];
  for (const arg of args) if (arg.type === 'json') comments.push(arg.name + ' is JSON text.');
  if (output === 'json') comments.push('Return the answer as JSON text, including any nulls.');
  const vector = output.endsWith('[]');
  if (c && vector) {
    params.push('int* returnSize');
    comments.push('Return a heap-allocated array and set *returnSize.');
  }
  if (output === 'void') comments.push('Modify s in place.');
  const ret = nativeType(output, lang);
  const header = c ? '' : lang === 'C++' ? 'class Solution {\npublic:\n    ' : 'class Solution {\n    public ';
  const stub = header + ret + ' ' + name + '(' + params.join(', ') + ') {';
  const indent = c ? '    ' : '        ';
  const placeholder = output === 'void' ? '' : ['int','long'].includes(output) ? '0' : output === 'bool' ? 'false'
    : output === 'json' ? '"null"' : output === 'text' ? '""' : c ? 'NULL' : lang === 'C++' ? '{}' : 'new ' + ret.slice(0,-2) + '[0]';
  const body = ['// Write your solution here.', ...(c && vector ? ['*returnSize = 0;'] : []),
    ...(placeholder ? ['return ' + placeholder + ';'] : [])];
  return [imports[lang], '', ...comments.map(t => '// ' + t), stub, ...body.map(t => indent + t),
    c ? '}' : '    }\n}' + (lang === 'C++' ? ';' : ''), ''].join('\n');
}
