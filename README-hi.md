# dsh-contract-renewal

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness के लिए पूरी तरह ऑफ़लाइन अनुबंध समाप्ति और नवीनीकरण-विंडो ट्रैकर: 7-फ़ील्ड अनुबंधों को अपेंड-ओनली रूप से पंजीकृत करता है, UTC तिथि के अनुसार परस्पर अनन्य समाप्त / नवीनीकरण-विंडो / शीघ्र-समाप्त समूहों में वर्गीकृत करता है और SHA-256 सत्यापित CSV निर्यात करता है।**

![dsh-contract-renewal tool result card in DeepSeek Harness Web UI](docs/assets/dsh-contract-renewal-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड समर्थित) · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · Zero runtime dependencies
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **2,998** (2026-11-02 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-11-02:2026-12-21/dsh-contract-renewal); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## अवलोकन

`dsh-contract-renewal` तीन टूल का उपयोग करके संरचित अनुबंध मेटाडेटा को स्थानीय रूप से ट्रैक करता है। यह प्रति अनुबंध 7 फ़ील्ड मान्य करता है, अनुबंधों को तीन परस्पर अनन्य समूहों (`expired`, `in_renewal_window`, `expiring_soon`) में समूहित करने के लिए UTC कैलेंडर दिनों में `days_left = end_date - as_of` की गणना करता है, और SHA-256 डाइजेस्ट के साथ RFC 4180 CSV रिपोर्ट निर्यात करता है। यह केवल तिथि और लेज़र अंकगणित करता है — शून्य दस्तावेज़ पार्सिंग, शून्य आउटबाउंड सूचनाएँ और शून्य नेटवर्क एक्सेस।

> **स्थिति सूचना**: वर्तमान में `alpha` है और केवल सार्वजनिक सिंथेटिक फ़िक्स्चर पर सत्यापित है; इसमें कोई ग्राहक डेटा नहीं है और यह कोई उत्पादन या कानूनी-सलाह का दावा नहीं करता।

## त्वरित शुरुआत

1. प्लगइन इंस्टॉल करें:

```sh
dsh plugin --profile <profile> add dsh-contract-renewal
```

2. पंजीकरण सत्यापित करें और गोल्डन क्विकस्टार्ट फ़िक्स्चर चलाएँ:

```sh
dsh --profile <profile> --dump-config | grep dsh-contract-renewal
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-contract-renewal
node samples/quickstart/run.mjs --check
```

3. नमूना समूह के साथ एजेंट को प्रॉम्प्ट करें:

```text
Register these 5 contracts, project expired, renewal-window, and expiring-within-90-days status as of 2026-12-01, and export a CSV report.
```

![dsh-contract-renewal quickstart output](docs/assets/quickstart.png)

अनइंस्टॉल करने के लिए `dsh plugin --profile <profile> remove dsh-contract-renewal` चलाएँ।

## मुख्य क्षमताएँ

- **परस्पर अनन्य समूह**: प्रत्येक अनुबंध प्रति `as_of` तिथि `expired`, `in_renewal_window` और `expiring_soon` में अधिकतम एक बार आता है (अन्य `counts.later` बढ़ाते हैं)।
- **अपेंड-ओनली स्थानीय रजिस्ट्री**: केस-इनसेंसिटिव अद्वितीय `contract_no` नियम (`E_CONTRACT_DUPLICATE`) के साथ `$DSH_HOME/storages/dsh-contract-renewal/contracts.jsonl` में प्रति अनुबंध एक JSON पंक्ति सहेजता है।
- **UTC कैलेंडर अंकगणित**: सख्त `YYYY-MM-DD` तिथियों को UTC दिन संख्याओं में परिवर्तित करके स्थानीय टाइमज़ोन और DST विचलन को समाप्त करता है।
- **सत्यापन योग्य CSV निर्यात और फेल-क्लोज्ड त्रुटियाँ**: `sha256`, पंक्ति संख्या और बाइट आकार के साथ RFC 4180 कोटेड CSV निर्यात करता है, और अमान्य तिथियों या पथों पर कार्रवाई योग्य `E_CONTRACT_XXX` त्रुटि कोड लौटाता है।

## यह कैसे काम करता है

![dsh-contract-renewal workflow diagram](docs/assets/dsh-contract-renewal-flow-v5-light.svg)

`contract_ingest` 7 फ़ील्ड मान्य करता है और `contracts.jsonl` में जोड़ता है। पढ़ने पर `days_left = end_date - as_of` का UTC में चार अनन्य चरणों (`<0` → `expired`, `0..renewal_window_days` → `in_renewal_window`, `<=within_days` → `expiring_soon`, अन्यथा `counts.later`) के माध्यम से मूल्यांकन किया जाता है, जो `contract_upcoming` और `contract_report` दोनों को संचालित करता है।

## कमांड, टूल और UI

| टूल | जोखिम | उद्देश्य |
|---|---|---|
| `contract_ingest` | R1 स्थानीय लेखन | 7 फ़ील्ड मान्य करता है और `contracts.jsonl` में अनुबंध जोड़ता है |
| `contract_upcoming` | R0 केवल-पठन | `as_of` (डिफ़ॉल्ट आज UTC) और `within_days` (डिफ़ॉल्ट 90) के अनुसार अनुबंधों को समूहित करता है |
| `contract_report` | R1 स्थानीय लेखन | पथ और `sha256` के साथ `exports/` में RFC 4180 CSV निर्यात करता है |

## कॉन्फ़िगरेशन

किसी Cordis कॉन्फ़िगरेशन कुंजी की आवश्यकता नहीं है; पैरामीटर प्रति टूल कॉल पास किए जाते हैं। पैरामीटर, समूह नियम और `DSH_CONTRACT_HOME` के लिए [docs/configuration.md](docs/configuration.md) देखें।

```yaml
- insert:
    - id: dsh-contract-renewal
      name: dsh-contract-renewal
```

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **सीमित स्थानीय भंडारण**: स्रोत अनुबंध दस्तावेज़ कभी नहीं पढ़ता या बदलता, कभी ईमेल नहीं भेजता या बाहरी CLM/OA API को कॉल नहीं करता, और सख्ती से `$DSH_HOME/storages/dsh-contract-renewal/` में लिखता है।
- **दायरा सीमाएँ**: केवल लेज़र और तिथि ट्रैकिंग; PDF/Word अनुबंध पाठ पार्स नहीं करता या खंड नहीं निकालता (`dsh-legal-clause` या `dsh-legal-intake` का उपयोग करें) और कानूनी सलाह का स्थान नहीं लेता।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC डिफ़ॉल्ट मोड समर्थित)
- **Node.js**: `^24.22.3 || >=26.13.1` (शून्य रनटाइम निर्भरताएँ)
- **Peer Dependencies**: `@deepseek-ai/cordis`, `@deepseek-ai/dsh-tools`

## विस्तार और उन्नत उपयोग

परीक्षणों में स्थानीय लेखन रूट ओवरराइड करने के लिए `DSH_CONTRACT_HOME` सेट करें, और बंडल किए गए 5-अनुबंध गोल्डन फ़िक्स्चर (`samples/quickstart/expected/result.json`) के विरुद्ध सत्यापन के लिए `pnpm run quickstart` चलाएँ।

## सामान्य प्रश्न

- **क्या कोई अनुबंध `in_renewal_window` और `expiring_soon` दोनों में आ सकता है?**
  नहीं। समूह सख्ती से परस्पर अनन्य हैं, और `in_renewal_window` को `expiring_soon` पर प्राथमिकता मिलती है।
- **टाइमज़ोन दिनों की गिनती को प्रभावित क्यों नहीं करता?**
  घटाव से पहले सभी ISO तिथियों को UTC दिन संख्याओं में बदल दिया जाता है, जिससे स्थानीय टाइमज़ोन या DST अंतर से बचा जाता है।
- **नवीनीकृत अनुबंध कैसे दर्ज किया जाना चाहिए?**
  चूँकि लेज़र केस-इनसेंसिटिव अद्वितीय संख्याओं के साथ अपेंड-ओनली है, इतिहास सुरक्षित रखने के लिए नवीनीकरण को नए `contract_no` के तहत पंजीकृत करें।

## पारिस्थितिकी तंत्र और अंतर-संचालनीयता

अनुबंध इनटेक, खंड समीक्षा और नवीनीकरण ट्रैकिंग के लिए `dsh-contract-suite`, `dsh-legal-intake` और `dsh-legal-clause` के साथ जुड़ता है। सभी 99 प्लगइन की सूची [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

- स्थानीय सत्यापन: `pnpm run check` (`lint`, `typecheck`, `test` और `gate` चलाता है)
- लाइसेंस: Apache-2.0 ([LICENSE](LICENSE) देखें)

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-contract-renewal)
<!-- /automd:footer -->
