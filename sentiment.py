from textblob import TextBlob
import re
from collections import Counter

# Common stopwords to filter out
STOPWORDS = {
    "the", "a", "an", "is", "it", "in", "on", "at", "to", "for", "of", "and",
    "or", "but", "not", "with", "this", "that", "was", "are", "be", "been",
    "have", "has", "had", "do", "does", "did", "will", "would", "could", "should",
    "very", "so", "we", "i", "my", "me", "they", "their", "our", "your", "you",
    "he", "she", "his", "her", "its", "as", "by", "from", "up", "about", "into",
    "than", "then", "there", "here", "when", "where", "which", "who", "what", "how",
    "just", "can", "also", "more", "no", "if", "all", "any", "some", "been"
}


def extract_keywords(text: str, top_n: int = 8) -> list:
    """Extract meaningful keywords from text."""
    text_lower = text.lower()
    words = re.findall(r'\b[a-z]{4,}\b', text_lower)
    filtered = [w for w in words if w not in STOPWORDS]
    freq = Counter(filtered)
    return [word for word, _ in freq.most_common(top_n)]


def analyze(text: str) -> dict:
    """
    Analyze sentiment of text using TextBlob.
    Returns sentiment label, polarity score, and keywords.
    """
    blob = TextBlob(text)
    polarity = blob.sentiment.polarity  # -1.0 to 1.0

    if polarity > 0.1:
        label = "positive"
    elif polarity < -0.1:
        label = "negative"
    else:
        label = "neutral"

    keywords = extract_keywords(text)

    return {
        "sentiment": label,
        "score": round(polarity, 4),
        "subjectivity": round(blob.sentiment.subjectivity, 4),
        "keywords": keywords
    }
