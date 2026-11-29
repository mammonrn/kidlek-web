# เผยแพร่เว็บไซต์เมื่อพร้อม

## 1. เผยแพร่ `dist-live` ด้วย GitHub Pages

GitHub Pages แบบ branch เลือกได้เฉพาะโฟลเดอร์รากหรือ `/docs` จึงใช้ workflow เพื่อเผยแพร่โฟลเดอร์ `dist-live` โดยตรง [คู่มือ publishing source ของ GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

1. ใน `mammonrn/kidlek-web` เปิด **Settings → Pages** แล้วเลือก **GitHub Actions** ที่หัวข้อ Build and deployment
2. เพิ่ม workflow จาก Pages template ใน `.github/workflows/` ให้ trigger เมื่อ push เข้า `main`
3. ในขั้น `actions/upload-pages-artifact` ตั้ง `path` เป็น `./dist-live` แล้วคงขั้น deploy artifact ตาม template ของ GitHub
4. เปิด **Settings → Pages → Custom domain** แล้วใส่ `xn--22cd2cudtd9c.com`
5. หลัง DNS ชี้ถูกและ GitHub ออกใบรับรองแล้ว จึงเลือก **Enforce HTTPS**

โฟลเดอร์ `dist-live` มีไฟล์ `CNAME` ที่ราก เนื้อหาเป็น `xn--22cd2cudtd9c.com` หากใช้ Actions ให้ตั้งค่า Custom domain ใน Pages ด้วย เพราะไฟล์ CNAME ใน artifact ไม่ได้ตั้งค่าโดเมนให้เอง [เอกสารโดเมน GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site)

## 2. ตั้ง DNS ใน GoDaddy

ตรวจว่าโดเมนใช้ nameservers ของ GoDaddy แล้วเปิด **Domain Portfolio → เลือกโดเมน → DNS → Add New Record** ตาม [คู่มือจัดการ DNS ของ GoDaddy](https://www.godaddy.com/help/manage-dns-records-680) เพิ่มระเบียนสำหรับ apex domain ดังนี้:

| Type | Name | Value |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| CNAME | www | mammonrn.github.io |

ลบ A/AAAA ระเบียนเดิมของ `@` ที่ชี้ไปยังบริการโฮสต์เก่า ก่อนบันทึกชุดใหม่ หากมีระเบียน `www` เดิมที่ชนกับ CNAME ให้แก้ระเบียนเดิมก่อน ระบบ DNS หนึ่งชื่อไม่ควรมี CNAME พร้อมระเบียนชนิดอื่น [ค่าระเบียน GitHub Pages](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site#configuring-an-apex-domain)

ตรวจการกระจาย DNS ด้วย PowerShell:

```powershell
Resolve-DnsName xn--22cd2cudtd9c.com -Type A
Resolve-DnsName www.xn--22cd2cudtd9c.com -Type CNAME
```

การเปลี่ยน DNS อาจใช้เวลาถึง 48 ชั่วโมงจึงจะเห็นครบทุกเครือข่าย [GoDaddy: เพิ่ม CNAME](https://www.godaddy.com/help/add-a-cname-record-19236)

## 3. ส่ง Sitemap ให้ Google

1. เพิ่มและยืนยัน Domain property `xn--22cd2cudtd9c.com` ใน [Google Search Console](https://search.google.com/search-console/)
2. หากใช้การยืนยัน DNS ให้คัดลอก TXT record ที่ Search Console แสดงไปเพิ่มใน DNS ของ GoDaddy แล้วกลับมายืนยัน
3. เปิด Sitemaps report ของ property แล้วส่ง `sitemap.xml` หรือ URL เต็ม `https://xn--22cd2cudtd9c.com/sitemap.xml`
4. เปิดรายงานภายหลังเพื่อตรวจสถานะการอ่าน Sitemap และแก้ข้อผิดพลาดถ้ามี [คู่มือส่ง Sitemap ของ Google](https://support.google.com/webmasters/answer/7451001)

## 4. ส่ง Sitemap ให้ Bing

1. เพิ่มและยืนยันเว็บไซต์ `https://xn--22cd2cudtd9c.com/` ใน [Bing Webmaster Tools](https://www.bing.com/webmasters/)
2. เลือกเว็บไซต์ แล้วเปิด **Sitemaps → Submit sitemap**
3. ส่ง `https://xn--22cd2cudtd9c.com/sitemap.xml` แล้วตรวจสถานะในรายการ Sitemap [คู่มือ Sitemap ของ Bing](https://www2.bing.com/webmasters/help/sitemaps-3b5cf6ed)

## ไฟล์ที่ใช้เผยแพร่

หลังรัน `build.py` ให้ตรวจ `dist-live/` ซึ่งมี HTML, assets, `CNAME`, `robots.txt` และ `sitemap.xml` สำหรับเผยแพร่จริง ส่วน `dist-preview/` มี noindex สำหรับตรวจภายใน
