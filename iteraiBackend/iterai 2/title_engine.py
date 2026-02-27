from __future__ import annotations
import re
from collections import Counter, defaultdict
from dataclasses import dataclass, field
from functools import lru_cache
from typing import Dict, FrozenSet, Iterable, List, Optional, Set, Tuple
import jellyfish
from rapidfuzz import fuzz
from unidecode import unidecode

LEET_MAP = str.maketrans("0134578@!", "oieastbba")
DISALLOWED_WORDS = {"police", "crime", "corruption", "cbi", "cid", "army"}
PREFIXES_SUFFIXES = {"the", "india", "samachar", "news"}
ADVANCED_PERIODICITY = {
    "daily", "weekly", "monthly", "fortnightly", "annual",
    "dainik", "saptahik", "masik", "varshik", "pratidin", "rozana"
}

WHITESPACE_RE = re.compile(r"\s+")
NON_ALNUM_RE = re.compile(r"[^a-z0-9\s]")

@lru_cache(maxsize=200000)
def _sanitize_cached(title: str) -> str:
    romanized_title = unidecode(title)
    de_leeted = romanized_title.lower().translate(LEET_MAP)
    cleaned = NON_ALNUM_RE.sub(" ", de_leeted)
    return WHITESPACE_RE.sub(" ", cleaned).strip()

@lru_cache(maxsize=200000)
def _metaphone_cached(text: str) -> str:
    return jellyfish.metaphone(text)

@lru_cache(maxsize=200000)
def _compact_ngrams_cached(compact: str, n: int) -> FrozenSet[str]:
    if not compact: return frozenset()
    if len(compact) <= n: return frozenset({compact})
    return frozenset(compact[i : i + n] for i in range(len(compact) - n + 1))

def sanitize_input(title: str) -> str:
    return _sanitize_cached(title or "")

def char_ngrams(text: str, n: int = 3) -> FrozenSet[str]:
    compact = text.replace(" ", "")
    return _compact_ngrams_cached(compact, n)

def make_acronym(words: List[str]) -> str:
    return "".join(word[0] for word in words if word)

@dataclass
class TitleIndex:
    registered_titles: Set[str] = field(default_factory=set)
    cancelled_titles: Set[str] = field(default_factory=set)
    defunct_titles: Set[str] = field(default_factory=set)
    
    canonical_titles: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    phonetic_map: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    sorted_titles_map: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    acronym_map: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    token_index: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    trigram_index: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))
    first_char_index: Dict[str, Set[str]] = field(default_factory=lambda: defaultdict(set))

    @property
    def active_blocks(self) -> Set[str]:
        # Both registered and cancelled titles will block new registrations!
        return self.registered_titles | self.cancelled_titles
        
    @property
    def existing_titles(self) -> Set[str]:
        # Maintain compatibility with existing code that references existing_titles if any
        return self.active_blocks

    def clear(self) -> None:
        self.registered_titles.clear(); self.cancelled_titles.clear(); self.defunct_titles.clear()
        self.canonical_titles.clear(); self.phonetic_map.clear()
        self.sorted_titles_map.clear(); self.acronym_map.clear(); self.token_index.clear()
        self.trigram_index.clear(); self.first_char_index.clear()

    def add_title(self, raw_title: str, status: str = "registered") -> None:
        normalized = sanitize_input(raw_title)
        if not normalized: return

        self.canonical_titles[normalized].add(raw_title.strip())

        # 🚨 DEFUNCT TITLES: Only track the exact match. Do NOT pollute phonetic maps/indexes!
        if status == "defunct":
            self.defunct_titles.add(normalized)
            return

        if status == "cancelled":
            self.cancelled_titles.add(normalized)
        else:
            self.registered_titles.add(normalized)

        # Standard indexing for active blocks
        words = normalized.split()
        metaphone = _metaphone_cached(normalized)
        if metaphone: self.phonetic_map[metaphone].add(normalized)

        if len(words) > 1:
            self.sorted_titles_map[" ".join(sorted(words))].add(normalized)
            acronym = make_acronym(words)
            if acronym: self.acronym_map[acronym].add(normalized)

        for token in set(words): self.token_index[token].add(normalized)
        for gram in char_ngrams(normalized): self.trigram_index[gram].add(normalized)
        if normalized: self.first_char_index[normalized[0]].add(normalized)

    def extend(self, titles: Iterable[str], status: str = "registered") -> None:
        for title in titles: self.add_title(title, status)

    def display_title(self, normalized_title: str) -> str:
        candidates = self.canonical_titles.get(normalized_title)
        return sorted(candidates)[0] if candidates else normalized_title.title()
    
    def _detect_combination(self, clean_title: str) -> Optional[List[str]]:
        words = clean_title.split()
        total_words = len(words)
        if total_words < 2: return None

        def segment(start: int) -> List[List[str]]:
            combos = []
            for end in range(start + 1, total_words + 1):
                phrase = " ".join(words[start:end])
                if phrase not in self.active_blocks or phrase == clean_title:
                    continue
                if end == total_words:
                    combos.append([phrase])
                else:
                    for tail in segment(end):
                        combos.append([phrase] + tail)
            return combos

        for grouping in segment(0):
            if len(grouping) >= 2:
                return [self.display_title(item) for item in grouping]
        return None
    
    def detect_lexical_conflicts(self, raw_title: str, *, precleaned: bool = False) -> Tuple[List[str], float, Optional[str]]:
        clean_title = raw_title if precleaned else sanitize_input(raw_title)
        if not clean_title: return ["Title cannot be empty."], 100.0, None

        defunct_msg = None
        if clean_title in self.defunct_titles:
            defunct_msg = "This title is inactive and maybe removed from the registered title list. You can try to submit your title for registration."

        if clean_title in self.cancelled_titles:
            return [f"This title is already in the cancelled list ('{self.display_title(clean_title)}'). You cannot put this title for registration."], 100.0, defunct_msg

        if clean_title in self.registered_titles:
            return [f"Exact match found with registered title '{self.display_title(clean_title)}'."], 100.0, defunct_msg

        metaphone = _metaphone_cached(clean_title)
        if metaphone and metaphone in self.phonetic_map:
            for matched in self.phonetic_map[metaphone]:
                if matched == clean_title: continue
                ratio = float(fuzz.ratio(clean_title, matched))
                if ratio >= 60.0:
                    return [f"Phonetic conflict with '{self.display_title(matched)}'."], max(92.0, ratio), defunct_msg

        best_score = 0.0
        best_match = None
        
        # Use robust candidate filtering for better performance on large sets
        candidates = self._candidate_titles(clean_title, max_candidates=700)
        
        for candidate in candidates:
            if candidate not in self.active_blocks: continue
            if abs(len(candidate) - len(clean_title)) > 10: continue
            score = float(fuzz.ratio(clean_title, candidate))
            if score > best_score:
                best_score = score
                best_match = candidate

        if best_match and best_score >= 70.0:
            return [f"Spelling variation too close to existing title '{self.display_title(best_match)}' ({best_score:.1f}%)."], best_score, defunct_msg

        return [], best_score, defunct_msg
    
    def _candidate_titles(self, clean_title: str, max_candidates: int = 700) -> Set[str]:
        score_counter: Counter[str] = Counter()
        words = clean_title.split()

        for token in set(words):
            for candidate in self.token_index.get(token, ()): score_counter[candidate] += 3
        for gram in char_ngrams(clean_title):
            for candidate in self.trigram_index.get(gram, ()): score_counter[candidate] += 1
        if clean_title:
            for candidate in self.first_char_index.get(clean_title[0], ()):
                if abs(len(candidate) - len(clean_title)) <= 8: score_counter[candidate] += 1

        return {candidate for candidate, _ in score_counter.most_common(max_candidates)}

def enforce_guidelines(title: str, index: Optional[TitleIndex] = None, *, precleaned: bool = False) -> List[str]:
    clean_title = title if precleaned else sanitize_input(title)
    words = clean_title.split()
    if not words: return []

    reasons = []
    words_set = set(words)
    
    disallowed = sorted(words_set.intersection(DISALLOWED_WORDS))
    if disallowed: reasons.append(f"Contains disallowed words: {', '.join(disallowed).upper()}.")

    if index:
        if words[0] in PREFIXES_SUFFIXES:
            base = " ".join(words[1:])
            if base in index.active_blocks:
                reasons.append(f"Disallowed prefix '{words[0].upper()}' creates conflict with '{index.display_title(base)}'.")
        if words[-1] in PREFIXES_SUFFIXES:
            base = " ".join(words[:-1])
            if base in index.active_blocks:
                reasons.append(f"Disallowed suffix '{words[-1].upper()}' creates conflict with '{index.display_title(base)}'.")

        periodicity_words = sorted(words_set.intersection(ADVANCED_PERIODICITY))
        if periodicity_words:
            base = " ".join([w for w in words if w not in ADVANCED_PERIODICITY])
            if base and base in index.active_blocks and base != clean_title:
                reasons.append(f"Disallowed addition of periodicity '{periodicity_words[0].upper()}' to existing title '{index.display_title(base)}'.")

        combination = index._detect_combination(clean_title)
        if combination:
            joined = " + ".join(combination)
            reasons.append(f"Illegally combines existing titles: {joined}.")

    return reasons