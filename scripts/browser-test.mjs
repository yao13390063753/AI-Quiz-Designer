import {chromium,expect} from '@playwright/test';
import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath,pathToFileURL} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('..',import.meta.url));
const output=path.join(root,'test-results');
await mkdir(output,{recursive:true});
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true});
const url=pathToFileURL(path.join(root,'dist/index.html')).href;
const key='ai-quiz-designer.midnight.v1';
const reports=[];
const action=(page,name)=>page.locator(`[data-action="${name}"]`);
const state=page=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);

try {
  for(const bit of [0,1]) {
    const context=await browser.newContext({viewport:bit?{width:390,height:844}:{width:1440,height:1000},acceptDownloads:true});
    await context.addInitScript(value=>{Object.defineProperty(window.crypto,'getRandomValues',{value:array=>(array.fill(value),array)});},bit);
    const page=await context.newPage();
    const errors=[];const network=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('request',request=>{if(/^https?:/.test(request.url())) network.push(request.url());});
    await page.goto(url);
    await expect(action(page,'start')).toBeVisible();
    await expect(page.locator('body')).not.toContainText('Baseline');
    const order=(await state(page)).order;
    assert.ok(order[0].startsWith(bit?'pipeline':'baseline'));
    await page.screenshot({path:path.join(output,bit?'mobile-intro.png':'desktop-intro.png'),fullPage:true});
    await action(page,'start').click();
    await expect(action(page,'next')).toBeDisabled();
    for(let round=0;round<2;round++) {
      for(let index=0;index<10;index++) {
        if(index===4) {await action(page,'skip').click();continue;}
        await page.locator('.answer-option').last().click();
        if(index===0 && round===0) {
          await action(page,'next').click();await action(page,'back').click();
          await expect(page.locator('input[name="answer"]').last()).toBeChecked();
          await page.reload();
          assert.deepEqual((await state(page)).order,order);
          await expect(page.locator('input[name="answer"]').last()).toBeChecked();
          const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
          assert.equal(overflow,false,'No horizontal overflow');
          await page.screenshot({path:path.join(output,bit?'mobile-question.png':'desktop-question.png'),fullPage:true});
        }
        await action(page,'next').click();
      }
      await expect(page.locator('#result-heading')).toBeVisible();
      await expect(page.locator('body')).not.toContainText('Baseline');
      await expect(page.locator('body')).not.toContainText('Pipeline');
      await action(page,'review').click();
      for(let index=0;index<10;index++) {
        if(index===0) {
          await page.locator('input[name="flag"][value="overlap"]').check();
          await page.locator('#item-comment').fill('浏览器自动验收文本：两个选项都想选。');
        } else if(index===1) await page.locator('input[name="no-issues"]').check();
        await action(page,'review-next').click();
      }
      await page.locator('input[name="rating-fun"][value="4"]').check();
      await expect(page.locator('input[name="rating-resultFit"]:checked')).toHaveCount(0);
      await action(page,'submit-feedback').click();
    }
    await expect(page.locator('#reveal-heading')).toBeVisible();
    await expect(page.locator('body')).toContainText('Baseline');
    await expect(page.locator('body')).toContainText('Pipeline');
    await page.locator('input[name="preference"][value="equal"]').check();
    const downloading=page.waitForEvent('download');await action(page,'export').click();
    const downloaded=await downloading;
    const saved=path.join(output,`automated-feedback-order-${bit}.json`);
    await downloaded.saveAs(saved);
    const feedback=JSON.parse(await readFile(saved,'utf8'));
    assert.deepEqual(feedback.displayedOrder.map(x=>x.quizId),order);
    assert.equal(feedback.quizzes.length,2);
    assert.equal(feedback.provenance.externalApiCalls,0);
    for(const response of feedback.quizzes) {
      assert.equal(response.answers.q5,null);
      assert.equal(response.score.answered,9);
      assert.deepEqual(response.questionFeedback.q1.flags,['overlap']);
      assert.equal(response.questionFeedback.q2.noIssues,true);
      assert.equal(response.questionFeedback.q3.reviewed,false);
      assert.equal(response.ratings.resultFit,null);
      assert.equal(response.ratings.fun,4);
    }
    assert.equal(feedback.preferenceAfterReveal,'equal');
    await page.screenshot({path:path.join(output,bit?'mobile-reveal.png':'desktop-reveal.png'),fullPage:true});
    await page.reload();await expect(page.locator('#reveal-heading')).toBeVisible();
    await page.locator('#reset-button').click();await page.locator('button[value="cancel"]').click();
    await expect(page.locator('#reveal-heading')).toBeVisible();
    await page.locator('#reset-button').click();await page.locator('button[value="reset"]').click();
    await expect(action(page,'start')).toBeVisible();
    assert.equal(Object.values((await state(page)).responses)[0].ratings.fun,null);
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    reports.push({case:bit?'mobile-pipeline-first':'desktop-baseline-first',passed:true,exportValidated:true,networkRequests:network.length});
    await context.close();
  }
  const context=await browser.newContext({viewport:{width:390,height:844}});
  await context.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new Error('test storage denied');}});});
  const page=await context.newPage();
  await page.goto(url);await action(page,'start').click();
  for(let i=0;i<10;i++) await action(page,'skip').click();
  await expect(page.locator('#result-heading')).toHaveText('先留一点空白');
  await expect(page.locator('#storage-note')).toContainText('保存不可用');
  reports.push({case:'storage-disabled-and-all-skipped',passed:true});
  await context.close();
  await writeFile(path.join(output,'browser-report.json'),JSON.stringify({automatedSoftwareChecks:true,notHumanEvaluation:true,browser:await browser.version(),reports},null,2));
  console.log(JSON.stringify(reports,null,2));
} finally {await browser.close();}
