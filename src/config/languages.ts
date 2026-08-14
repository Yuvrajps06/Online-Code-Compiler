import { env } from "./env.js";

export type LanguageConfig = {
  id: string;
  displayName: string;
  sourceFile: string;
  image: string;
  compileCommand?: string[];
  runCommand: string[];
};

export const languages: Record<string, LanguageConfig> = {
  python: {
    id: "python",
    displayName: "Python 3",
    sourceFile: "main.py",
    image: env.PYTHON_IMAGE,
    runCommand: ["python3", "/workspace/main.py"]
  }
};

export function getLanguage(language: string): LanguageConfig | undefined {
  return languages[language];
}

export function supportedLanguages(): string[] {
  return Object.keys(languages);
}
