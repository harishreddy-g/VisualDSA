import assert from 'node:assert/strict';
import test from 'node:test';
import { discoverRuntimes, evaluateSubmission } from '../src/utils/judge.js';
import { scenarioProblems } from '../../shared/practice/scenarios.mjs';
import { getPracticeStarters } from '../../shared/practice/starters.mjs';
import { languages } from '../../shared/practice/signatures.mjs';

const endpoint = process.env.VISUALDSA_TEST_PISTON_URL;
const solutions = {
  'cache-span': `function cacheSpan(files, limit) {
    const counts = new Map();
    let left=0, best=0;
    for (let i=0; i<files.length; i++) {
      const x = files[i];
      counts.set(x,(counts.get(x)||0)+1);
      while(counts.size>limit) {
        const y = files[left++];
        if(counts.get(y)===1) counts.delete(y);
        else counts.set(y,counts.get(y)-1);
      }
      best=Math.max(best,i-left+1);
    }
    return best;
  }`,
  'repair-shifts': `function repairShifts(pay, rest) {
    const dp=[0];
    for(let i=0;i<pay.length;i++) {
      const j=Math.min(pay.length,i+1+rest[i]);
      dp[i+1]=Math.max(dp[i],dp[i+1]||0);
      dp[j]=Math.max(dp[i]+pay[i],dp[j]||0);
    }
    return dp[pay.length];
  }`,
  'station-express': `function stationExpress(express) {
    const dist=[0], queue=[0];
    for (const i of queue) for (const j of [i-1,i+1,express[i]]) {
      if(j>=0 && j<express.length && dist[j]===undefined) {
        queue.push(j);
        dist[j]=dist[i]+1;
      }
    }
    return dist[express.length-1];
  }`,
  'upload-credits': `function uploadCredits(fees, credits) {
    const freq=Array(10001).fill(0);
    for(const fee of fees) freq[fee]++;
    let due=0;
    for(let x=10000;x>0;x--) {
      const free=Math.min(credits,freq[x]);
      due+=x*(freq[x]-free);
      credits-=free;
    }
    return due;
  }`,
  'village-signal': `function villageSignal(sites, radius) {
    let towers=0, i=sites.length-1;
    while(i>=0) {
      const first=sites[i];
      while(i>0 && sites[i-1]>=first-radius) i--;
      const end=sites[i]-radius;
      while(i>=0 && sites[i]>=end) i--;
      towers++;
    }
    return towers;
  }`,
  'drone-loop': `function droneLoop(moves) {
    const times=new Map([[0,0]]);
    let t=0, position=0, best=0;
    for(const dir of moves) {
      t++;
      position+=({N:40001,S:-40001,E:1,W:-1})[dir];
      if(!times.has(position)) times.set(position,t);
      best=Math.max(best,t-times.get(position));
    }
    return best;
  }`,
};

function repairCode(problem, language) {
  if (language === 'Python') return `def repairShifts(pay, rest):
    dp = [0] * (len(pay) + 1)
    for i in reversed(range(len(pay))):
        dp[i] = max(dp[i+1], pay[i]+dp[min(len(pay), i+rest[i]+1)])
    return dp[0]`;
  const length = {Java:'pay.length', C:'paySize', 'C++':'pay.size()', 'C#':'pay.Length'}[language];
  const array = ['C','C++'].includes(language) ? 'int dp[10001] = {0};' : 'int[] dp = new int[n+1];';
  return getPracticeStarters(problem)[language].replace('return 0;', `
    int n = ${length};
    ${array}
    for(int i=n-1; i>=0; i--) {
      int j = i+1+rest[i];
      int take = pay[i]+dp[j<n ? j : n];
      dp[i] = take > dp[i+1] ? take : dp[i+1];
    }
    return dp[0];`);
}

test('online scenario checks accept correct solutions at full input size', {
  skip: !endpoint, timeout: 180000,
}, async t => {
  process.env.PISTON_EXECUTE_URL = endpoint;
  await discoverRuntimes();
  for (const problem of scenarioProblems) {
    for (const language of problem.slug === 'repair-shifts' ? languages : ['JavaScript']) {
      await t.test(problem.slug + ' ' + language, async () => {
        const code = language === 'JavaScript' ? solutions[problem.slug] : repairCode(problem,language);
        const result = await evaluateSubmission({language, problem, code, submit:true});
        assert.equal(result.status, 'Accepted', result.diagnostic || result.message);
        assert.deepEqual(result.results, []);
      });
    }
  }
});
