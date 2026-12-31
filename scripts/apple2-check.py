"""Run with Playwright and Chromium against a locally built site."""
import sys
from playwright.sync_api import sync_playwright

# Boot sector prints 256 A characters, then waits forever.
disk = bytearray(143360)
disk[:14] = bytes([1, 169, 193, 162, 0, 157, 0, 4, 232, 208, 250, 76, 11, 8])
pixels = """() => {
 const c = document.querySelector('#screen');
 if(c.width!==560)return false;
 const d=c.getContext('2d').getImageData(0,0,560,384).data;
 let n=0;
 for(let i=0;i<d.length;i+=4)if(d[i]>100)n++;
 return n===15360;
}"""
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(locale='ja-JP')
    page.set_default_timeout(60000)
    page.on('pageerror', lambda e: print(e, flush=True))
    page.goto(sys.argv[1])
    page.wait_for_function("!document.querySelector('#open').disabled")
    page.set_input_files('#register-file', dict(name='boot-test.dsk',
                         mimeType='application/octet-stream', buffer=bytes(disk)))
    page.wait_for_function(pixels)
    print('boot OK', flush=True)
    page.locator('#save-disk').evaluate('b=>b.click()')
    page.wait_for_function("!document.querySelector('#save-disk').disabled")
    assert page.evaluate("""() => new Promise(resolve=>{
      const request=indexedDB.open('pc98ish-v1');
      request.onsuccess=()=>{const q=request.result.transaction('files').objectStore('files').getAll();
       q.onsuccess=()=>resolve(Array.from(q.result.find(r=>r.engine==='apple2').bytes))}
    })""") == list(disk)
    page.reload()
    page.locator('.play-button[aria-label*="boot-test"]').click()
    page.wait_for_function(pixels)
    print('reload and replay OK')
    browser.close()
