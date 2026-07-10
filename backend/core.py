import ast
import Levenshtein


def extract_ast_features(code_str):
    try:
        tree = ast.parse(code_str)
    except SyntaxError:
        return []
    return [type(node).__name__ for node in ast.walk(tree)]


def jaccard_similarity(set1, set2):
    union = set1 | set2
    if not union:
        return 100.0
    intersection = set1 & set2
    return round((len(intersection) / len(union)) * 100, 2)


def calculate_similarity(code1, code2):
    features1 = extract_ast_features(code1)
    features2 = extract_ast_features(code2)
    features1_str = " ".join(features1)
    features2_str = " ".join(features2)
    max_len = max(len(features1_str), len(features2_str))
    if max_len == 0:
        levenshtein_score = 100.0
    else:
        distance = Levenshtein.distance(features1_str, features2_str)
        levenshtein_score = max(0.0, 100.0 - (distance / max_len) * 100.0)
    jaccard_score = jaccard_similarity(set(features1), set(features2))
    return round((levenshtein_score * 0.7) + (jaccard_score * 0.3), 2)
