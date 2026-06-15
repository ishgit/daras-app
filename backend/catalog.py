"""DARAS catalog — curated metadata for Learn topics and Government Schemes.

Each entry maps a content slug to a multilingual title + summary and the
filename stem in ``knowledge_base/``. We resolve the actual markdown body at
request time by appending the language suffix.
"""
from __future__ import annotations

import re
from pathlib import Path
from typing import List, Optional

KB_DIR = Path(__file__).parent / "knowledge_base"

# ---------------------------------------------------------------------------
# Catalog (titles + summaries hand-curated; bodies come from KB files)
# ---------------------------------------------------------------------------

SCHEMES: List[dict] = [
    {
        "slug": "pm_mudra_yojana",
        "category": "credit",
        "icon": "briefcase",
        "color": "#2E63F6",
        "title": {
            "en": "PM Mudra Yojana",
            "hi": "प्रधानमंत्री मुद्रा योजना",
            "bn": "প্রধানমন্ত্রী মুদ্রা যোজনা",
        },
        "summary": {
            "en": "Collateral-free loans up to ₹20 lakh for small businesses.",
            "hi": "छोटे व्यवसायों के लिए ₹20 लाख तक का गारंटी-मुक्त ऋण।",
            "bn": "ক্ষুদ্র ব্যবসায়ের জন্য ২০ লক্ষ টাকা পর্যন্ত জামানতমুক্ত ঋণ।",
        },
    },
    {
        "slug": "pm_svanidhi",
        "category": "credit",
        "icon": "shopping-cart",
        "color": "#2E63F6",
        "title": {
            "en": "PM SVANidhi",
            "hi": "पीएम स्वनिधि",
            "bn": "পিএম স্বনিধি",
        },
        "summary": {
            "en": "Working-capital loans for street vendors up to ₹50,000.",
            "hi": "रेहड़ी-पटरी विक्रेताओं के लिए ₹50,000 तक का कार्यशील पूंजी ऋण।",
            "bn": "রাস্তার বিক্রেতাদের জন্য ৫০,০০০ টাকা পর্যন্ত কার্যকরী মূলধন ঋণ।",
        },
    },
    {
        "slug": "kisan_credit_card",
        "category": "agriculture",
        "icon": "leaf",
        "color": "#138808",
        "title": {
            "en": "Kisan Credit Card (KCC)",
            "hi": "किसान क्रेडिट कार्ड",
            "bn": "কিষাণ ক্রেডিট কার্ড",
        },
        "summary": {
            "en": "Easy short-term credit for farmers at 4% effective interest.",
            "hi": "किसानों के लिए 4% प्रभावी ब्याज पर अल्पकालिक ऋण।",
            "bn": "কৃষকদের জন্য ৪% কার্যকর সুদে স্বল্পমেয়াদী ঋণ।",
        },
    },
    {
        "slug": "pm_kisan_samman_nidhi",
        "category": "agriculture",
        "icon": "leaf",
        "color": "#138808",
        "title": {
            "en": "PM-KISAN Samman Nidhi",
            "hi": "पीएम-किसान सम्मान निधि",
            "bn": "পিএম-কিষাণ সম্মান নিধি",
        },
        "summary": {
            "en": "₹6,000 per year direct income support for farmer families.",
            "hi": "किसान परिवारों को ₹6,000 प्रति वर्ष की प्रत्यक्ष आय सहायता।",
            "bn": "কৃষক পরিবারগুলিকে বছরে ৬,০০০ টাকার সরাসরি আয় সহায়তা।",
        },
    },
    {
        "slug": "pm_jan_dhan_yojana",
        "category": "banking",
        "icon": "credit-card",
        "color": "#1A2340",
        "title": {
            "en": "PM Jan Dhan Yojana",
            "hi": "पीएम जन धन योजना",
            "bn": "পিএম জন ধন যোজনা",
        },
        "summary": {
            "en": "Zero-balance bank account with RuPay debit card & overdraft.",
            "hi": "जीरो बैलेंस बैंक खाता, RuPay डेबिट कार्ड व ओवरड्राफ्ट सुविधा।",
            "bn": "জিরো ব্যালান্স ব্যাংক অ্যাকাউন্ট, RuPay ডেবিট কার্ড ও ওভারড্রাফট।",
        },
    },
    {
        "slug": "atal_pension_yojana",
        "category": "pension",
        "icon": "users",
        "color": "#F5A623",
        "title": {
            "en": "Atal Pension Yojana",
            "hi": "अटल पेंशन योजना",
            "bn": "অটল পেনশন যোজনা",
        },
        "summary": {
            "en": "Guaranteed monthly pension of ₹1,000 to ₹5,000 after age 60.",
            "hi": "60 वर्ष के बाद ₹1,000 से ₹5,000 तक की मासिक पेंशन।",
            "bn": "৬০ বছরের পর প্রতি মাসে ১,০০০ থেকে ৫,০০০ টাকার পেনশন।",
        },
    },
    {
        "slug": "pm_kisan_maandhan_yojana",
        "category": "pension",
        "icon": "users",
        "color": "#F5A623",
        "title": {
            "en": "PM Kisan Maandhan Yojana",
            "hi": "पीएम किसान मानधन योजना",
            "bn": "পিএম কিষাণ মানধন যোজনা",
        },
        "summary": {
            "en": "₹3,000 monthly pension for small & marginal farmers.",
            "hi": "छोटे व सीमांत किसानों के लिए ₹3,000 मासिक पेंशन।",
            "bn": "ক্ষুদ্র ও প্রান্তিক কৃষকদের জন্য মাসিক ৩,০০০ টাকার পেনশন।",
        },
    },
    {
        "slug": "pm_shram_yogi_maandhan_yojana",
        "category": "pension",
        "icon": "users",
        "color": "#F5A623",
        "title": {
            "en": "PM Shram Yogi Maandhan Yojana",
            "hi": "पीएम श्रम योगी मानधन योजना",
            "bn": "পিএম শ্রম যোগী মানধন যোজনা",
        },
        "summary": {
            "en": "₹3,000 monthly pension for unorganised-sector workers.",
            "hi": "असंगठित क्षेत्र के श्रमिकों के लिए ₹3,000 मासिक पेंशन।",
            "bn": "অসংগঠিত খাতের শ্রমিকদের জন্য মাসিক ৩,০০০ টাকার পেনশন।",
        },
    },
    {
        "slug": "pm_jeevan_jyoti_bima_yojana",
        "category": "insurance",
        "icon": "shield",
        "color": "#D32F2F",
        "title": {
            "en": "PM Jeevan Jyoti Bima Yojana",
            "hi": "पीएम जीवन ज्योति बीमा योजना",
            "bn": "পিএম জীবন জ্যোতি বীমা যোজনা",
        },
        "summary": {
            "en": "₹2 lakh life cover for just ₹436/year.",
            "hi": "केवल ₹436 प्रति वर्ष में ₹2 लाख का जीवन बीमा।",
            "bn": "বছরে মাত্র ৪৩৬ টাকায় ২ লক্ষ টাকার জীবন বীমা।",
        },
    },
    {
        "slug": "pm_suraksha_bima_yojana",
        "category": "insurance",
        "icon": "shield",
        "color": "#D32F2F",
        "title": {
            "en": "PM Suraksha Bima Yojana",
            "hi": "पीएम सुरक्षा बीमा योजना",
            "bn": "পিএম সুরক্ষা বীমা যোজনা",
        },
        "summary": {
            "en": "₹2 lakh accident cover for just ₹20/year.",
            "hi": "केवल ₹20 प्रति वर्ष में ₹2 लाख का दुर्घटना बीमा।",
            "bn": "বছরে মাত্র ২০ টাকায় ২ লক্ষ টাকার দুর্ঘটনা বীমা।",
        },
    },
    {
        "slug": "sukanya_samriddhi_yojana",
        "category": "savings",
        "icon": "piggy-bank",
        "color": "#F5A623",
        "title": {
            "en": "Sukanya Samriddhi Yojana",
            "hi": "सुकन्या समृद्धि योजना",
            "bn": "সুকন্যা সমৃদ্ধি যোজনা",
        },
        "summary": {
            "en": "Tax-free savings scheme for the girl child at ~8.2% interest.",
            "hi": "बेटियों के लिए लगभग 8.2% ब्याज वाली कर-मुक्त बचत योजना।",
            "bn": "কন্যাসন্তানের জন্য প্রায় ৮.২% সুদে কর-মুক্ত সঞ্চয় প্রকল্প।",
        },
    },
]

LEARN_TOPICS: List[dict] = [
    {
        "slug": "financial_literacy_faqs",
        "icon": "book",
        "color": "#2E63F6",
        "title": {
            "en": "Financial Literacy — FAQs",
            "hi": "वित्तीय साक्षरता — सामान्य प्रश्न",
            "bn": "আর্থিক সাক্ষরতা — সাধারণ প্রশ্ন",
        },
        "summary": {
            "en": "Plain-language answers to everyday money questions.",
            "hi": "रोज़मर्रा के पैसे के सवालों के सरल जवाब।",
            "bn": "দৈনন্দিন অর্থ-সংক্রান্ত প্রশ্নের সরল উত্তর।",
        },
    },
    {
        "slug": "how_to_open_bank_account",
        "icon": "credit-card",
        "color": "#1A2340",
        "title": {
            "en": "How to Open a Bank Account",
            "hi": "बैंक खाता कैसे खोलें",
            "bn": "ব্যাংক অ্যাকাউন্ট কীভাবে খুলবেন",
        },
        "summary": {
            "en": "Step-by-step guide, KYC documents and what to ask.",
            "hi": "चरणबद्ध गाइड, KYC दस्तावेज़ और क्या पूछें।",
            "bn": "ধাপে-ধাপে গাইড, KYC কাগজপত্র ও কী জিজ্ঞাসা করবেন।",
        },
    },
    {
        "slug": "financing_sources",
        "icon": "wallet",
        "color": "#2E63F6",
        "title": {
            "en": "Where Should You Borrow From?",
            "hi": "उधार कहाँ से लें?",
            "bn": "কোথা থেকে ঋণ নেবেন?",
        },
        "summary": {
            "en": "Banks vs MFIs vs SHGs vs moneylenders — pros, cons, real rates.",
            "hi": "बैंक, माइक्रोफाइनेंस, स्वयं सहायता समूह बनाम साहूकार — असली ब्याज दरें।",
            "bn": "ব্যাংক, MFI, SHG বনাম মহাজন — আসল সুদের হার।",
        },
    },
    {
        "slug": "debt_recovery_rights",
        "icon": "shield",
        "color": "#D32F2F",
        "title": {
            "en": "Your Rights If a Recovery Agent Visits",
            "hi": "वसूली एजेंट आए तो आपके अधिकार",
            "bn": "রিকভারি এজেন্ট এলে আপনার অধিকার",
        },
        "summary": {
            "en": "What RBI rules say recovery agents can and cannot do.",
            "hi": "RBI के अनुसार वसूली एजेंट क्या कर सकते हैं और क्या नहीं।",
            "bn": "RBI অনুযায়ী রিকভারি এজেন্ট কী করতে পারে ও কী পারে না।",
        },
    },
    {
        "slug": "fraud_and_scam_protection",
        "icon": "alert-circle",
        "color": "#D32F2F",
        "title": {
            "en": "Spot & Avoid Financial Scams",
            "hi": "वित्तीय धोखाधड़ी पहचानें और बचें",
            "bn": "আর্থিক প্রতারণা চিনুন ও এড়িয়ে চলুন",
        },
        "summary": {
            "en": "OTP scams, fake loan apps, Ponzi schemes — and how to report.",
            "hi": "OTP धोखा, फर्जी लोन ऐप, पोंजी योजनाएँ — और रिपोर्ट कैसे करें।",
            "bn": "OTP প্রতারণা, ভুয়া ঋণ অ্যাপ, পন্‌জি স্কিম — কীভাবে রিপোর্ট করবেন।",
        },
    },
    {
        "slug": "gold_sgb_vs_physical",
        "icon": "trending-up",
        "color": "#F5A623",
        "title": {
            "en": "Gold — Physical vs Sovereign Gold Bonds",
            "hi": "सोना — फिजिकल बनाम सॉवरेन गोल्ड बॉन्ड",
            "bn": "সোনা — ফিজিক্যাল বনাম সার্বভৌম স্বর্ণ বন্ড",
        },
        "summary": {
            "en": "Which is safer, cheaper and earns extra interest?",
            "hi": "कौन सा सुरक्षित, सस्ता और अतिरिक्त ब्याज देने वाला है?",
            "bn": "কোনটি বেশি নিরাপদ, সস্তা ও অতিরিক্ত সুদ দেয়?",
        },
    },
    {
        "slug": "rbi_lending_guidelines",
        "icon": "book",
        "color": "#1A2340",
        "title": {
            "en": "RBI Lending Guidelines — Plain English",
            "hi": "RBI ऋण नियम — सरल भाषा में",
            "bn": "RBI ঋণ নির্দেশিকা — সরল ভাষায়",
        },
        "summary": {
            "en": "Interest caps, fair-practice code and your borrower rights.",
            "hi": "ब्याज सीमा, फेयर प्रैक्टिस कोड और उधारकर्ता के अधिकार।",
            "bn": "সুদের সীমা, ফেয়ার প্র্যাকটিস কোড ও ঋণগ্রহীতার অধিকার।",
        },
    },
    {
        "slug": "government_schemes",
        "icon": "landmark",
        "color": "#2E63F6",
        "title": {
            "en": "All Government Schemes — Overview",
            "hi": "सभी सरकारी योजनाएँ — परिचय",
            "bn": "সকল সরকারি প্রকল্প — পরিচিতি",
        },
        "summary": {
            "en": "A quick directory of central schemes for low-income households.",
            "hi": "कम आय वाले परिवारों के लिए केंद्रीय योजनाओं की त्वरित सूची।",
            "bn": "নিম্ন আয়ের পরিবারের জন্য কেন্দ্রীয় প্রকল্পের দ্রুত তালিকা।",
        },
    },
]

CATEGORIES: List[dict] = [
    {"id": "all", "label": {"en": "All", "hi": "सभी", "bn": "সব"}},
    {"id": "credit", "label": {"en": "Credit", "hi": "ऋण", "bn": "ঋণ"}},
    {"id": "agriculture", "label": {"en": "Agriculture", "hi": "कृषि", "bn": "কৃষি"}},
    {"id": "banking", "label": {"en": "Banking", "hi": "बैंकिंग", "bn": "ব্যাংকিং"}},
    {"id": "pension", "label": {"en": "Pension", "hi": "पेंशन", "bn": "পেনশন"}},
    {"id": "insurance", "label": {"en": "Insurance", "hi": "बीमा", "bn": "বীমা"}},
    {"id": "savings", "label": {"en": "Savings", "hi": "बचत", "bn": "সঞ্চয়"}},
]


# ---------------------------------------------------------------------------
# Body resolver — picks the right language file for a slug
# ---------------------------------------------------------------------------

def _read_md(stem: str) -> Optional[str]:
    fpath = KB_DIR / f"{stem}.md"
    if not fpath.exists():
        return None
    try:
        return fpath.read_text(encoding="utf-8")
    except Exception:
        return None


def load_body(slug: str, language: str) -> Optional[dict]:
    """Return {body, language_resolved} for a slug.

    Tries the requested language first, then a sensible fallback chain:
    requested → en → base (no suffix / Hinglish) → first available.
    """
    lang = (language or "").lower() or "en"
    candidates = [f"{slug}_{lang}", slug, f"{slug}_en", f"{slug}_hi", f"{slug}_bn"]
    seen = set()
    for stem in candidates:
        if stem in seen:
            continue
        seen.add(stem)
        body = _read_md(stem)
        if body:
            resolved = lang if stem.endswith(f"_{lang}") else (
                "en" if stem.endswith("_en") else (
                    "hi" if stem.endswith("_hi") else (
                        "bn" if stem.endswith("_bn") else "hinglish"
                    )
                )
            )
            return {"body": body, "language_resolved": resolved}
    return None


def get_scheme(slug: str) -> Optional[dict]:
    for s in SCHEMES:
        if s["slug"] == slug:
            return s
    return None


def get_topic(slug: str) -> Optional[dict]:
    for t in LEARN_TOPICS:
        if t["slug"] == slug:
            return t
    return None


# ---------------------------------------------------------------------------
# Markdown excerpt for cards (strip headings, take first ~140 chars)
# ---------------------------------------------------------------------------

def excerpt(body: str, length: int = 160) -> str:
    if not body:
        return ""
    text = re.sub(r"^#+\s.*$", "", body, flags=re.MULTILINE)
    text = re.sub(r"[*_`>#-]", " ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return (text[:length] + "…") if len(text) > length else text
