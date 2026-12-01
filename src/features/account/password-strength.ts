export type PasswordStrength = "weak" | "medium" | "strong";

const MIN_LENGTH = 8;

const COMMON = new Set([
  "password",
  "senha",
  "contrasena",
  "contraseña",
  "qwerty",
  "qwertyuiop",
  "asdfgh",
  "admin",
  "welcome",
  "letmein",
  "iloveyou",
  "teamo",
  "nexus",
  "abc",
  "abcdef",
]);

const CLASSES = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/];

function isSequence(value: string) {
  const codes = [...value].map((c) => c.charCodeAt(0));
  const steps = new Set(codes.slice(1).map((c, i) => c - codes[i]));
  return steps.size === 1 && (steps.has(1) || steps.has(-1));
}

function isPredictable(password: string) {
  const lower = password.toLowerCase();
  const letters = lower.replace(/[^\p{L}]/gu, "");
  return (
    COMMON.has(lower) ||
    (letters !== "" && COMMON.has(letters)) ||
    new Set(lower).size <= 3 ||
    isSequence(lower)
  );
}

export function passwordStrength(password: string): PasswordStrength | null {
  if (password === "") return null;
  if (password.length < MIN_LENGTH || isPredictable(password)) return "weak";
  const classes = CLASSES.filter((re) => re.test(password)).length;
  const strong = (password.length >= 12 && classes >= 2) || (password.length >= 10 && classes >= 3);
  return strong ? "strong" : "medium";
}
