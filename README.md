# SET Investment Platform — 3 กลยุทธ์การลงทุนหุ้นไทย (ธ.ค. 2569+)

หน้าเว็บแพลตฟอร์มสรุปแผนการลงทุนหุ้นไทยครบ 3 กลยุทธ์ (Static Financial Dashboard สำหรับ GitHub Pages) พัฒนาจากข้อมูลที่ **Investment PM** และทีมวิเคราะห์อนุมัติแล้ว

- **GitHub Repository:** https://github.com/ThTpk/SET_Investment
- **GitHub Pages URL:** https://thtpk.github.io/SET_Investment/
- **วันที่ข้อมูลอ้างอิง:** 4 ธันวาคม 2569 (`2026-12-04`)

## 3 กลยุทธ์บนแพลตฟอร์ม (สลับได้ทันทีผ่าน Strategy Switcher Bar / URL Hash)

1. **ระยะกลาง 6 เดือน (`#strategy=medium` · `./data/pm_final_plan.json`):** Balanced Core 6 หุ้น (85%: ADVANC, BDMS, CPN, BBL, KTB, WHA) + เงินสดสำรอง (15%) พร้อม Backtest 6 เดือน, แผนเข้าซื้อ 3 ไม้, WACC/ROI, Key Indicators และ FY2027E Projection
2. **ระยะยาว 3–5 ปี+ (`#strategy=long-term` · `./data/long_term_plan.json`):** Quality Value & Economic Moat — Top 6 Core (90%: ADVANC, CPALL, BDMS, CPN, PTTEP, BBL) + เงินสดสำรอง (10%) + Watchlist 4 ตัว (BH, KTC, WHA, OSP) พร้อม DCF/DDM, Margin of Safety, Buy Zone และ Projection รายปี FY27E–FY30E
3. **หุ้นนอกสายตา (`#strategy=hidden-gems` · `./data/hidden_gems_plan.json`):** Hidden Gems & Value Trap Forensic Audit 6 ด้าน — Top 6 Passed (100%: VIH, FM, ILM, HUMAN, DITTO, TMAN) + Watchlist 2 ตัว (MEB, AAI) + กล่องเตือนแดงคัดออก 2 หุ้นกับดัก (NYT, SNC) พร้อมเพดานสภาพคล่อง (8.0 ลบ./5 วัน, 16.0 ลบ./10 วัน) และ Projection ปี 2570–2571

## โครงสร้างพอร์ตหลัก (Core Portfolio)

| หุ้น | ธีมการลงทุน | น้ำหนัก | ปันผลปกติ | รอบ XD คาดการณ์ |
| :--- | :--- | :---: | :---: | :--- |
| **ADVANC** | Growth / Digital Infra & Core Yield | 18% | 5.22%* | ปลาย ก.พ. 2570 |
| **BDMS** | Defensive Healthcare Quality | 16% | 3.65% | ต้น–กลาง มี.ค. 2570 |
| **CPN** | Domestic Retail & Mixed-Use Quality | 16% | 3.71% | ต้น–กลาง มี.ค. 2570 |
| **BBL** | Deep Value & Dividend Bank | 13% | 5.51% | ปลาย เม.ย. 2570 |
| **KTB** | Quality Momentum & Dividend Bank | 12% | 4.88% | กลาง เม.ย. 2570 |
| **WHA** | FDI & Data Center Satellite Growth | 10% | 4.79% | ต้น–กลาง พ.ค. 2570 |
| **CASH** | เงินสดสำรองเชิงกลยุทธ์ | 15% | — | ปรับ 10–40% ตามดัชนี SET |

*\*หมายเหตุ: ใช้เฉพาะ Regular Dividend Yield (ไม่นำปันผลพิเศษครั้งเดียวของ ADVANC 10.30% หรือ GULF 5.42% มารวมคำนวณ)*

- **Watchlist:** `CPALL`, `GULF`
- **คัดออก (Excluded):** `AMATA`, `SCB`

## ฟีเจอร์หลักบนหน้าเว็บ

1. **Interactive Budget Calculator:** ปรับงบลงทุนจำลอง (ค่าเริ่มต้น 100,000 บาท + ปุ่มลัด 50k / 100k / 300k / 500k / 1M) คำนวณเงินบาทต่อหุ้น, เงินต่อไม้เข้าซื้อ (3 ไม้), ปันผลปกติคาดการณ์ และงบความเสี่ยง Stop Loss แบบ Real-time
2. **KPI Summary Cards:** สรุปผล Backtest 6 เดือน (+2.88% vs SET -8.00%, Alpha +10.88%), Max Drawdown (-7.52%), Portfolio Beta (0.55), Regular Dividend Yield (4.59% / 3.90%), Total Return 12M (+22.99% / +19.54%) และงบความเสี่ยง SL (-4.82%)
3. **Interactive Charts (Chart.js):** กราฟเส้น Equity Curve 6 เดือน, โดนัทสัดส่วนพอร์ต, กราฟกลุ่มอุตสาหกรรม และกราฟเปรียบเทียบกรอบราคา (SL / ทุนเฉลี่ย / TP1 / TP2 / Consensus) พร้อมโหมด R:R
4. **Interactive Stock Price Charts (`#stock-prices`):** กราฟราคาหุ้นขนาดใหญ่เลือกดูได้ครบทั้ง 10 หุ้น (Core 6 / Watchlist 2 / คัดออก 2) + โหมดเปรียบเทียบพอร์ตหลัก 6 ตัว vs SET (Base=100), สลับกรอบเวลา 1M / 3M / 6M, สวิตช์เปิด-ปิดเส้นแผนลงทุน (TP2/TP1/Avg/SL/Consensus) และเส้น EMA20/50/200 พร้อมกริดกราฟราคาขนาดย่อ 6 หุ้นหลักบนหน้าหลัก
5. **WACC, ROI & Key Indicators (`#wacc-indicators`):** สรุปสมมติฐาน CAPM (Rf 1.90%, ERP 6.30%), ค่าเฉลี่ยถ่วงน้ำหนักพอร์ต (Non-Bank ROIC vs WACC และ Bank Model ROE vs Ke), กราฟแท่งเปรียบเทียบ Economic Spread และ Expected ROI (@ TP1 / @ TP2 / 1Y Plan) พร้อมตาราง 3 แท็บครบ 10 หุ้น (WACC/Ke & ROI, Fundamental Indicators, Technical Indicators)
6. **Financial Projection ปี 2570 (`#projections`):** กรอบสมมติฐาน 3 สถานการณ์ (Bull 25% / Base 50% / Bear 25%), การ์ดสรุป ROI พอร์ตหลักปี 2570, กราฟแท่ง Grouped Bar เปรียบเทียบ Expected ROI (Bull / Base / Bear) ทั้ง 8 หุ้นแนะนำ พร้อมรายละเอียดฐาน TTM & FY2026E → ประมาณการ FY2027E และตัวขับเคลื่อนรายหุ้น
7. **Detail Drawer + กราฟ 6 เดือนรายตัว:** คลิกที่หุ้นใดก็ได้เพื่อดูกราฟราคาปิด 126 วัน พร้อมเส้นแนวแผนเทรด, การ์ด WACC/Ke & Expected ROI, ตาราง Financial Projection ปี 2570 (Bull/Base/Bear), Fundamental & Technical Indicators ครบชุด, Catalysts, Key Risks และเหตุผล PM
8. **นโยบายเงินสดไดนามิก, กฎบริหารความเสี่ยง 5 ข้อ, แผนปฏิบัติการ 6 เดือน, ปฏิทิน XD, ภาพรวมมหภาค, อภิธานคำศัพท์ และแหล่งอ้างอิงจริง** พร้อมสลับธีม Light / Dark และรองรับทั้งเดสก์ท็อปและมือถือ

## โครงสร้างไฟล์

```text
.
├── index.html               # โครงสร้างหน้า Dashboard หลัก
├── styles.css               # ระบบสไตล์ Light/Dark และ Responsive Layout
├── app.js                   # โหลด JSON, คำนวณงบ Real-time, เรนเดอร์ Chart.js & Detail Drawer
├── data/
│   └── pm_final_plan.json   # ข้อมูลต้นทาง (Single Source of Truth)
├── .nojekyll                # ปิด Jekyll บน GitHub Pages เพื่อเสิร์ฟไฟล์ Static โดยตรง
└── README.md
```

## การเปิดทดสอบบนเครื่อง (Local Preview)

เนื่องจากหน้าเว็บโหลดข้อมูลผ่าน `fetch('./data/pm_final_plan.json')` กรุณาเปิดผ่าน local HTTP server:

```bash
python -m http.server 8000
```

จากนั้นเปิดเบราว์เซอร์ไปที่ `http://localhost:8000`

## ข้อจำกัดความรับผิดชอบ (Disclaimer)

ข้อมูลและแผนการลงทุนฉบับนี้จัดทำขึ้นเพื่อการศึกษาและประกอบการตัดสินใจเท่านั้น ไม่ใช่คำแนะนำการลงทุนส่วนบุคคลตาม พ.ร.บ. หลักทรัพย์ฯ ผลตอบแทนในอดีตมิได้ยืนยันผลตอบแทนในอนาคต ผู้ลงทุนควรพิจารณาระดับความเสี่ยงและศึกษาข้อมูลก่อนตัดสินใจลงทุน
