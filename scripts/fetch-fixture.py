"""Télécharge 3 pages MSD Manuals (cardiologie) et en extrait le texte
pour simuler un gros cours de médecine réel."""
import urllib.request
from bs4 import BeautifulSoup

URLS = [
    ("PHYSIOPATHOLOGIE ET DIAGNOSTIC DE L'INSUFFISANCE CARDIAQUE",
     "https://www.msdmanuals.com/fr/professional/troubles-cardiovasculaires/insuffisance-cardiaque/insuffisance-cardiaque"),
    ("INSUFFISANCE CARDIAQUE CHRONIQUE : TRAITEMENT DE FOND",
     "https://www.msdmanuals.com/fr/professional/troubles-cardiovasculaires/insuffisance-cardiaque/insuffisance-cardiaque-chronique"),
    ("INSUFFISANCE CARDIAQUE AIGUË : PRISE EN CHARGE",
     "https://www.msdmanuals.com/fr/professional/troubles-cardiovasculaires/insuffisance-cardiaque/insuffisance-cardiaque-aigu%C3%AB"),
]

parts = []
for title, url in URLS:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    html = urllib.request.urlopen(req, timeout=30).read()
    soup = BeautifulSoup(html, "html.parser")
    main = soup.find("main") or soup.body
    for tag in main.find_all(["script", "style", "nav", "header", "footer", "img", "figure"]):
        tag.decompose()
    text = "\n".join(line.strip() for line in main.get_text("\n").splitlines() if line.strip())
    parts.append(f"\n\n===== PARTIE : {title} =====\n\n{text}")

full = "".join(parts)
with open("scripts/fixture-cours.txt", "w", encoding="utf-8") as f:
    f.write(full)
print(f"{len(full)} caractères")
