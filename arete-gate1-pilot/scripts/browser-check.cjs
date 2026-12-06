const path = require('node:path');
const crypto = require('node:crypto');
const runtime = process.env.ARETE_BROWSER_RUNTIME || path.join(process.env.USERPROFILE, 'Documents/Methena/AI QA/.arete-runner-cli');
process.env.PLAYWRIGHT_BROWSERS_PATH = path.join(runtime,'browsers');
const {chromium,request} = require(path.join(runtime,'node_modules/playwright'));
async function launchBrowser() {
  const server = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
  // Send only the site under test to the sandbox proxy; background Chrome
  // services have no route. This avoids triggering unrelated approval prompts.
  const args = [];
  if (server) {
    const proxy = new URL(server);
    const pac = 'function FindProxyForURL(url,host){return host==="methena.com"?' +
      JSON.stringify('PROXY '+proxy.host) + ':"PROXY 127.0.0.1:9";}';
    args.push('--proxy-pac-url=data:application/x-ns-proxy-autoconfig;base64,'+Buffer.from(pac).toString('base64'));
  }
  return chromium.launch({headless:true,args});
}
module.exports = {launchBrowser, request};
if (require.main === module) (async () => {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({viewport:{width:1280,height:800}});
    const response = await page.goto('https://methena.com/login/', {waitUntil:'domcontentloaded',timeout:35000});
    await page.getByRole('button',{name:'Login',exact:true}).waitFor({state:'visible'});
    await page.locator('input[type=password]').waitFor({state:'visible'});
    if (page.url() !== 'https://methena.com/login/' || await page.title() !== 'Login - Methena') throw Error('Login page not rendered');
    const email = page.getByRole('textbox',{name:/Email/i});
    await email.click();

    if (!await email.evaluate(el => el === document.activeElement)) throw Error('Email did not receive focus after click');
    const screenshot = await page.screenshot({path:process.argv[2]});
    console.log(JSON.stringify({url:page.url(),title:await page.title(),status:response.status(),bytes:screenshot.length,sha256:crypto.createHash('sha256').update(screenshot).digest('hex')}));
  } finally { await browser.close(); }
})().catch(error=>{console.error(error.message);process.exitCode=1});
