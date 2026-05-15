import yaml from "js-yaml";
import { minimatch } from "minimatch";

interface ConfigMapping {
  code: string;
  docs: string;
}

interface PRDocConfig {
  mappings: ConfigMapping[];
  skip_patterns: string[];
  max_files_threshold: number;
  docs_repo: string | null;
}

const DEFAULT_CONFIG: PRDocConfig = {
  mappings: [],
  skip_patterns: ["*.test.*", "*.spec.*", "*_test.py", "*.test.ts", "*.test.tsx"],
  max_files_threshold: 20,
  docs_repo: null,
};

export function parseConfig(rawYaml: string): PRDocConfig {
  try {
    const config = yaml.load(rawYaml) as Partial<PRDocConfig>;
    if (!config || typeof config !== "object") {
      return DEFAULT_CONFIG;
    }
    return { ...DEFAULT_CONFIG, ...config };
  } catch (error) {
    console.warn(`Failed to parse .prdoc.yml: ${error}`);
    return DEFAULT_CONFIG;
  }
}

export function getAffectedDocFiles(changedFiles: string[], config: PRDocConfig) {
  const affected: { code_file: string; doc_file: string }[] = [];
  const seenDocs = new Set<string>();
  const mappings = config.mappings || [];

  for (const changedFile of changedFiles) {
    for (const mapping of mappings) {
      const pattern = mapping.code || "";
      const docPath = mapping.docs || "";
      if (minimatch(changedFile, pattern) && !seenDocs.has(docPath)) {
        affected.push({ code_file: changedFile, doc_file: docPath });
        seenDocs.add(docPath);
      }
    }
  }

  return affected;
}

export function shouldSkipFile(filePath: string, config: PRDocConfig): boolean {
  const skipPatterns = config.skip_patterns || [];
  return skipPatterns.some((pattern) => minimatch(filePath, pattern));
}
