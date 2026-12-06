import {launchBrowser} from './browser-check.cjs';

export async function checkAddition(url) {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.goto(url);
    const observations = [];
    for (const [a,b,expected] of [[2,3,5],[0,0,0],[-2,3,1]]) {
      await page.getByLabel('First integer').fill(String(a));
      await page.getByLabel('Second integer').fill(String(b));
      await page.getByRole('button',{name:'Add'}).click();
      const actual = await page.getByLabel('Sum').textContent();
      observations.push({a,b,expected,actual});
    }
    return observations;
  } finally {
    await browser.close();
  }
}
