"""Normalize the publication line on a public Scholar profile."""

import re
import unicodedata


def _key(name):
    return re.sub(r"[\W_]", "", name.casefold().replace("&", "and"))


def _aliases(names):
    return {_key(alias): label for label, aliases in names.items()
            for alias in (label, *aliases)}


CONFERENCES = _aliases({
    "CVPR": ("Conference on Computer Vision and Pattern Recognition",
             "Computer Vision and Pattern Recognition Conference",
             "Computer Vision and Pattern Recognition"),
    "ICCV": ("International Conference on Computer Vision",),
    "ECCV": ("European Conference on Computer Vision",),
    "WACV": ("Winter Conference on Applications of Computer Vision",),
    "ACCV": ("Asian Conference on Computer Vision",),
    "BMVC": ("British Machine Vision Conference",),
    "3DV": ("International Conference on 3D Vision",),
    "AAAI": ("AAAI Conference on Artificial Intelligence",),
    "IJCAI": ("International Joint Conference on Artificial Intelligence",),
    "ICLR": ("International Conference on Learning Representations",),
    "ICML": ("International Conference on Machine Learning",),
    "NeurIPS": ("NIPS", "Advances in Neural Information Processing Systems",
                "Conference on Neural Information Processing Systems"),
    "ACM MM": ("International Conference on Multimedia", "ACM Multimedia"),
    "ICME": ("International Conference on Multimedia and Expo",),
    "ICASSP": ("International Conference on Acoustics, Speech and Signal Processing",),
    "CoRL": ("Conference on Robot Learning",),
    "RSS": ("Robotics: Science and Systems",),
    "ICRA": ("International Conference on Robotics and Automation",),
    "IROS": ("International Conference on Intelligent Robots and Systems",),
    "ITSC": ("International Conference on Intelligent Transportation Systems",),
    "IV": ("Intelligent Vehicles Symposium",),
    "ACL": ("Annual Meeting of the Association for Computational Linguistics",),
    "EMNLP": ("Conference on Empirical Methods in Natural Language Processing",),
    "SIGGRAPH": ("ACM SIGGRAPH",),
    "COLM": ("Conference on Language Modeling",),
    "Humanoids": ("International Conference on Humanoid Robots",),
    "IJCNN": ("International Joint Conference on Neural Networks",),
    "ICIP": ("International Conference on Image Processing",),
    "ICPR": ("International Conference on Pattern Recognition",),
})

JOURNALS = _aliases({
    "TPAMI": ("PAMI", "Transactions on Pattern Analysis and Machine Intelligence",
              "Trans. Pattern Anal. Mach. Intell."),
    "IJCV": ("International Journal of Computer Vision",),
    "Information Fusion": ("Inf. Fusion",),
    "Pattern Recognition": ("PR",),
    "T-RO": ("Transactions on Robotics",),
    "IJRR": ("International Journal of Robotics Research",),
    "RA-L": ("Robotics and Automation Letters",),
    "TCSVT": ("Transactions on Circuits and Systems for Video Technology",),
    "TIP": ("Transactions on Image Processing",),
    "TMM": ("Transactions on Multimedia",),
    "TITS": ("Transactions on Intelligent Transportation Systems",),
    "T-IV": ("Transactions on Intelligent Vehicles",),
    "TGRS": ("Transactions on Geoscience and Remote Sensing",),
    "ISPRS JPRS": ("ISPRS Journal of Photogrammetry and Remote Sensing",),
    "CVIU": ("Computer Vision and Image Understanding",),
    "TNNLS": ("Transactions on Neural Networks and Learning Systems",),
    "TMLR": ("Transactions on Machine Learning Research",),
    "JMLR": ("Journal of Machine Learning Research",),
    "IEEE Access": (),
    "Science Robotics": (),
    "Nature": (),
    "Science": (),
    "Nature Machine Intelligence": (),
    "Nature Communications": (),
    "Robotics and Autonomous Systems": (),
    "Neural Networks": (),
})

# Remove bibliographic prefixes only when trying known names. Keep the original
# display name for unfamiliar sources, including truncated Scholar entries.
PREFIX = re.compile(
    r"^(?:(?:proceedings of|the|ieee(?:/(?:cvf|rsj))?|acm|\d+(?:st|nd|rd|th)|"
    r"20\d\d|[a-z]+teenth|[a-z]+ty[- ](?:first|second|third|fourth|fifth|sixth|seventh|eighth|ninth))\s+)+",
    re.I,
)


def classify_venue(text, year):
    """Return (display name, status) without assuming an unspecified acceptance."""
    text = " ".join(unicodedata.normalize("NFKC", text or "").split())
    if re.search(r"\b(?:arxiv|corr)\b", text, re.I):
        return "arXiv", "preprint"
    for server in ("bioRxiv", "medRxiv", "TechRxiv", "SSRN"):
        if re.search(rf"\b{server}\b", text, re.I):
            return server, "preprint"
    if re.search(r"\bpreprint\b|预印本", text, re.I):
        return "Preprint", "preprint"

    if re.fullmatch(r",?\s*(?:19|20)\d\d", text):
        return "", "unknown"
    # A qualifier after a year or page range can change eligibility. Check it
    # before removing bibliographic numbers and everything following them.
    if re.search(
        r"\b(?:submitted|submission|under review|in review|not accepted|rejected|"
        r"withdrawn|short papers?|findings|demos?|demonstrations?)\b|在投|未录用|撤稿",
        text, re.I,
    ):
        return text, "unknown"
    # Scholar appends year, volume, issue and pages to venue names.
    name = re.sub(r"(?:\s*,\s*|\s+)\d+(?:\s*\([^)]+\))?(?:\s*[-–]\s*\d+)?(?:\s*,.*)?$", "", text)
    name = re.sub(r"\s*[-–—(·,:]?\s*\b(?:oral|spotlight|poster)\)?$", "", name, flags=re.I)
    name = name.strip(" ,")
    if not name:
        return name, "unknown"
    accepted = re.search(r"\b(?:accepted|to appear|forthcoming)\b|已录用", text, re.I)
    if accepted:
        name = re.sub(r"(?i)\b(?:accepted(?: at| by| to| in)?|to appear(?: in)?|forthcoming)\b|已录用", "", name)
        name = name.strip(" ,()-–:·")
    status = "accepted" if accepted else "published"

    # Do not roll workshops into the main conference's paper count.
    workshop = re.search(r"\bworkshops?\b", text, re.I)
    base = name[:workshop.start()].strip(" -:(") if workshop else name
    base = re.sub(r"\s*['’]?(?:19|20)\d{2}$", "", base)
    bare = PREFIX.sub("", base)
    # Drop only a matching acronym or year. A trailing "(demo)" or other
    # qualifier can identify a different track and should not be discarded.
    suffix = re.fullmatch(r"(.*?)\s*\(([^()]+)\)", bare)
    if suffix:
        label, extra = map(_key, suffix.groups())
        expected = CONFERENCES.get(label) or JOURNALS.get(label)
        if expected and extra in {_key(expected), str(year)}:
            bare = suffix[1]
    for candidate in (base, bare):
        key = _key(candidate)
        if key in {"cvprw", "iccvw", "eccvw", "wacvw"}:
            return CONFERENCES[key[:-1]] + " Workshops", status
        if key in CONFERENCES:
            return CONFERENCES[key] + (" Workshops" if workshop else ""), status
        if not workshop and key in JOURNALS:
            return JOURNALS[key], status
    # Keep the full name when an explicit conference or journal has no alias.
    if name and not re.search(r"\.\.\.|…", name) and (
        re.search(r"\b(?:Conference on|Symposium on|Journal of|Transactions on|Workshop on)\s+\w", name, re.I)
        or re.search(r"\S+\s+(?:Conference|Journal|Symposium|Congress)$", name, re.I)
        or re.match(r"Proceedings of (?:the )?.*(?:Conference|Symposium|Workshop|Meeting|Congress)\b", name, re.I)
        or re.search(r"\s\d+\s*(?:\(\d+\))?\s*,\s*(?:\d+[-–]\d+|\d{5,})\b", text)
    ):
        return name, status
    return name, "unknown"
