import React, { useState, useCallback } from "react";
import {
  Upload,
  Download,
  AlertCircle,
  Cpu,
  Layers,
  Network,
  FileText,
  Edit2,
  RefreshCw,
  Save,
  FileJson,
  Activity,
  Tag,
  Zap,
  Flame,
  Check,
} from "lucide-react";

// --- STYLING COMPONENTS (From UiStyle.jsx) ---

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children?: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "xs" | "sm" | "md" | "lg";
  icon?: React.ElementType;
  className?: string;
}

const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  size = "sm",
  icon: Icon,
  className = "",
  ...props
}) => {
  const baseStyles =
    "inline-flex items-center justify-center rounded-xl font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-zinc-950 disabled:opacity-50 disabled:cursor-not-allowed";

  const variants = {
    primary:
      "bg-gradient-to-r from-orange-300 to-rose-400 hover:from-orange-200 hover:to-rose-300 text-zinc-900 shadow-lg shadow-rose-500/20 border-0",
    secondary:
      "bg-zinc-800/50 text-zinc-200 border border-zinc-700/50 hover:bg-zinc-800 hover:border-zinc-600 shadow-sm backdrop-blur-sm",
    ghost: "text-zinc-400 hover:bg-zinc-800/50 hover:text-rose-300",
    danger:
      "bg-rose-950/30 text-rose-300 border border-rose-900/30 hover:bg-rose-900/40",
  };

  const sizes = {
    xs: "px-2.5 py-1 text-xs",
    sm: "px-4 py-2 text-sm",
    md: "px-6 py-3 text-base",
    lg: "px-8 py-4 text-lg",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {Icon && (
        <Icon
          size={size === "md" || size === "lg" ? 18 : 16}
          className={variant === "primary" ? "text-zinc-900/80 mr-2" : "mr-2"}
        />
      )}
      {children}
    </button>
  );
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "warning" | "primary" | "purple";
  className?: string;
}

const Badge: React.FC<BadgeProps> = ({
  children,
  variant = "neutral",
  className = "",
}) => {
  const base =
    "inline-flex items-center px-2.5 py-0.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border backdrop-blur-sm";
  const variants = {
    neutral: "bg-zinc-800/50 border-zinc-700/50 text-zinc-400",
    success: "bg-emerald-500/10 border-emerald-500/20 text-emerald-300",
    warning: "bg-amber-400/10 border-amber-400/20 text-amber-200",
    primary: "bg-rose-500/10 border-rose-500/20 text-rose-300",
    purple: "bg-purple-500/10 border-purple-500/20 text-purple-300",
  };

  return (
    <span className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </span>
  );
};

interface CardProps {
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({
  title,
  children,
  action,
  className = "",
}) => (
  <div
    className={`bg-zinc-900/80 backdrop-blur-sm rounded-2xl border border-zinc-800/60 shadow-xl shadow-black/20 ${className}`}
  >
    {title && (
      <div className="px-5 py-4 border-b border-zinc-800/60 flex justify-between items-center">
        <h3 className="text-sm font-bold text-zinc-200">{title}</h3>
        {action}
      </div>
    )}
    <div className="p-5">{children}</div>
  </div>
);

// --- TYPY APLIKACJI ---

type ProcessingStats = {
  partsFound: number;
  assembliesFound: number;
  totalEntities: number;
  relationsFound: number;
  metadataFieldsFound: number;
  propertiesFound: number;
  replacementsPerformed: number;
  rawCounts: Record<string, number>;
};

type StepProperty = {
  id: string;
  name: string;
  value: string;
};

type TreeNode = {
  id: string;
  originalName: string;
  isAssembly: boolean;
  children: TreeNode[];
  properties: StepProperty[];
};

type MetadataField = {
  key: string;
  label: string;
  originalValue: string;
  value: string;
  isList: boolean;
};

// --- SILNIK PARSUJĄCY (TOKENIZER) ---

const stepTokenizer = (text: string): string[] => {
  const entities: string[] = [];
  let buffer = "";
  let inString = false;
  let inComment = false;
  const len = text.length;

  for (let i = 0; i < len; i++) {
    const char = text[i];
    const nextChar = text[i + 1];

    if (inComment) {
      if (char === "*" && nextChar === "/") {
        inComment = false;
        i++;
      }
      continue;
    }

    if (inString) {
      if (char === "'") {
        if (nextChar === "'") {
          buffer += "''"; // Keep escaped quotes
          i++;
        } else {
          inString = false;
          buffer += "'";
        }
      } else {
        buffer += char;
      }
      continue;
    }

    if (char === "/" && nextChar === "*") {
      inComment = true;
      i++;
      continue;
    }

    if (char === "'") {
      inString = true;
      buffer += "'";
      continue;
    }

    if (char === ";") {
      if (buffer.trim()) {
        entities.push(buffer.trim());
      }
      buffer = "";
      continue;
    }

    if (char === "\n" || char === "\r") {
      buffer += " ";
    } else {
      buffer += char;
    }
  }

  if (buffer.trim()) entities.push(buffer.trim());

  return entities;
};

// --- PARSERY POMOCNICZE ---

const robustParseStepArgs = (str: string): string[] => {
  const args: string[] = [];
  let current = "";
  let inQuote = false;
  let parenDepth = 0;

  for (let i = 0; i < str.length; i++) {
    const char = str[i];

    if (inQuote) {
      if (char === "'") {
        if (str[i + 1] === "'") {
          current += "''";
          i++;
        } else {
          inQuote = false;
          current += char;
        }
      } else {
        current += char;
      }
      continue;
    }

    if (char === "'") {
      inQuote = true;
      current += char;
    } else if (char === "(") {
      parenDepth++;
      current += char;
    } else if (char === ")") {
      parenDepth--;
      current += char;
    } else if (char === "," && parenDepth === 0) {
      args.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  if (current) args.push(current.trim());
  return args;
};

const unquote = (str: string) => {
  const match = str.match(/^'(.*)'$/);
  return match ? match[1].replace(/''/g, "'") : str;
};

const parseStepList = (str: string): string => {
  if (str.startsWith("(") && str.endsWith(")")) {
    const inner = str.slice(1, -1);
    if (!inner.trim()) return "";
    const args = robustParseStepArgs(inner);
    return args.map(unquote).join("; ");
  }
  return unquote(str);
};

const formatStepValue = (val: string, isList: boolean): string => {
  const escape = (s: string) => s.replace(/'/g, "''");
  if (isList) {
    if (!val.trim()) return "()";
    const parts = val.split(";").map((s) => `'${escape(s.trim())}'`);
    return `(${parts.join(", ")})`;
  }
  return `'${escape(val)}'`;
};

const extractId = (ref: string | undefined) => {
  if (!ref) return null;
  const match = ref.match(/#(\d+)/);
  return match ? match[1] : null;
};

// --- KOMPONENT GŁÓWNY ---

const StepAnonymizer = () => {
  const [file, setFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [processedUrl, setProcessedUrl] = useState<string | null>(null);
  const [stats, setStats] = useState<ProcessingStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [treeData, setTreeData] = useState<TreeNode[]>([]);
  const [anonymizationMap, setAnonymizationMap] = useState<Map<string, string>>(
    new Map(),
  );
  const [metadata, setMetadata] = useState<MetadataField[]>([]);

  const [isDirty, setIsDirty] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "process" | "tree" | "meta" | "debug"
  >("process");

  const analyzeFile = async () => {
    if (!file) return;
    setIsProcessing(true);
    setError(null);
    setProcessedUrl(null);
    setStats(null);
    setTreeData([]);
    setAnonymizationMap(new Map());
    setMetadata([]);
    setIsDirty(false);
    setProgress(5);

    try {
      const text = await file.text();
      setProgress(15);

      const entities = stepTokenizer(text);
      setProgress(40);

      const defToForm = new Map<string, string>();
      const formToProd = new Map<string, string>();
      const prodToName = new Map<string, string>();
      const relations: { parentDef: string; childDef: string }[] = [];

      const propDefToProdDef = new Map<string, string>();
      const propDefToRep = new Map<string, string>();
      const repToItems = new Map<string, string[]>();
      const itemData = new Map<string, { name: string; value: string }>();

      const rawCounts: Record<string, number> = {};
      const foundMetadata: MetadataField[] = [];

      entities.forEach((line) => {
        if (!line.startsWith("#")) {
          if (line.includes("FILE_NAME")) {
            const match = line.match(/FILE_NAME\s*\((.*)\)/);
            if (match) {
              const args = robustParseStepArgs(match[1]);
              if (args.length >= 7) {
                const originalName = unquote(args[0]);
                foundMetadata.push({
                  key: "FILE_NAME.name",
                  label: "Nazwa Pliku",
                  isList: false,
                  originalValue: originalName,
                  value: originalName,
                });
                const originalAuthor = parseStepList(args[2]);
                foundMetadata.push({
                  key: "FILE_NAME.author",
                  label: "Autor",
                  isList: true,
                  originalValue: originalAuthor,
                  value:
                    !originalAuthor || originalAuthor.trim() === ""
                      ? ""
                      : "Anonymous",
                });
                const originalOrg = parseStepList(args[3]);
                foundMetadata.push({
                  key: "FILE_NAME.org",
                  label: "Organizacja",
                  isList: true,
                  originalValue: originalOrg,
                  value:
                    !originalOrg || originalOrg.trim() === ""
                      ? ""
                      : "Anonymous Org",
                });
                const originalSys = unquote(args[5]);
                foundMetadata.push({
                  key: "FILE_NAME.system",
                  label: "System Źródłowy",
                  isList: false,
                  originalValue: originalSys,
                  value:
                    !originalSys || originalSys.trim() === ""
                      ? ""
                      : "Step Anonymizer",
                });
              }
            }
          } else if (line.includes("FILE_DESCRIPTION")) {
            const match = line.match(/FILE_DESCRIPTION\s*\((.*)\)/);
            if (match) {
              const args = robustParseStepArgs(match[1]);
              if (args.length >= 1) {
                const originalDesc = parseStepList(args[0]);
                foundMetadata.push({
                  key: "FILE_DESCRIPTION.desc",
                  label: "Opis Pliku",
                  isList: true,
                  originalValue: originalDesc,
                  value:
                    !originalDesc || originalDesc.trim() === ""
                      ? ""
                      : "Anonymized Geometry",
                });
              }
            }
          }
          return;
        }

        const eqIndex = line.indexOf("=");
        if (eqIndex === -1) return;

        const idStr = line.substring(0, eqIndex).trim();
        const rest = line.substring(eqIndex + 1).trim();
        const entityId = extractId(idStr);
        if (!entityId) return;

        const parenIndex = rest.indexOf("(");
        if (parenIndex === -1) return;

        const type = rest.substring(0, parenIndex).trim().toUpperCase();
        const content = rest
          .substring(parenIndex + 1, rest.lastIndexOf(")"))
          .trim();

        rawCounts[type] = (rawCounts[type] || 0) + 1;

        if (
          type === "PRODUCT_DEFINITION" ||
          type === "PRODUCT_DEFINITION_WITH_ASSOCIATED_DOCUMENTS"
        ) {
          const args = robustParseStepArgs(content);
          const formRef = args.find(
            (a) => a.startsWith("#") && !a.includes("CONTEXT"),
          );
          if (formRef) defToForm.set(entityId, extractId(formRef)!);
        } else if (type.startsWith("PRODUCT_DEFINITION_FORMATION")) {
          const args = robustParseStepArgs(content);
          const prodRef = args.find((a) => a.startsWith("#"));
          if (prodRef) formToProd.set(entityId, extractId(prodRef)!);
        } else if (type === "PRODUCT") {
          const args = robustParseStepArgs(content);
          const name = args.length > 1 ? unquote(args[1]) : "Unknown";
          prodToName.set(entityId, name);
        } else if (
          type.includes("USAGE_OCCURRENCE") ||
          type === "ASSEMBLY_COMPONENT_USAGE"
        ) {
          const args = robustParseStepArgs(content);
          const refs = args.filter((a) => a.startsWith("#"));
          if (refs.length >= 2) {
            const parentDef = extractId(refs[0]);
            const childDef = extractId(refs[1]);
            if (parentDef && childDef) relations.push({ parentDef, childDef });
          }
        } else if (type === "PROPERTY_DEFINITION") {
          const args = robustParseStepArgs(content);
          const prodDefRef = args[2];
          if (prodDefRef && prodDefRef.startsWith("#")) {
            propDefToProdDef.set(entityId, extractId(prodDefRef)!);
          }
        } else if (type === "PROPERTY_DEFINITION_REPRESENTATION") {
          const args = robustParseStepArgs(content);
          const propDefRef = args[0];
          const repRef = args[1];
          if (propDefRef && repRef) {
            propDefToRep.set(extractId(propDefRef)!, extractId(repRef)!);
          }
        } else if (type === "REPRESENTATION") {
          const args = robustParseStepArgs(content);
          if (args.length >= 2) {
            const listStr = args[1];
            if (listStr.startsWith("(")) {
              const inner = listStr.slice(1, -1);
              const itemRefs = inner
                .split(",")
                .map((s) => extractId(s.trim()))
                .filter((x) => x) as string[];
              repToItems.set(entityId, itemRefs);
            }
          }
        } else if (type === "DESCRIPTIVE_REPRESENTATION_ITEM") {
          const args = robustParseStepArgs(content);
          if (args.length >= 2) {
            const name = unquote(args[0]);
            const value = unquote(args[1]);
            itemData.set(entityId, { name, value });
          }
        }
      });

      setMetadata(foundMetadata);
      setProgress(60);

      const getProdId = (defId: string) => {
        const formId = defToForm.get(defId);
        if (!formId) return null;
        return formToProd.get(formId);
      };

      const assemblyProductIds = new Set<string>();
      const productGraph = new Map<string, Set<string>>();
      const allProductIds = new Set<string>(prodToName.keys());

      relations.forEach(({ parentDef, childDef }) => {
        const parentProd = getProdId(parentDef);
        const childProd = getProdId(childDef);

        if (parentProd && childProd) {
          assemblyProductIds.add(parentProd);
          if (!productGraph.has(parentProd))
            productGraph.set(parentProd, new Set());
          productGraph.get(parentProd)?.add(childProd);
        }
      });

      const productProperties = new Map<string, StepProperty[]>();

      propDefToRep.forEach((repId, propDefId) => {
        const prodDefId = propDefToProdDef.get(propDefId);
        if (prodDefId) {
          const prodId = getProdId(prodDefId);
          if (prodId) {
            const items = repToItems.get(repId);
            if (items) {
              items.forEach((itemId) => {
                const data = itemData.get(itemId);
                if (data) {
                  if (!productProperties.has(prodId)) {
                    productProperties.set(prodId, []);
                  }
                  productProperties.get(prodId)!.push({
                    id: itemId,
                    name: data.name,
                    value: data.value,
                  });
                }
              });
            }
          }
        }
      });

      let partCounter = 1;
      let assemblyCounter = 1;
      let propCounter = 1;
      const initialAnonMap = new Map<string, string>();

      allProductIds.forEach((prodId) => {
        if (assemblyProductIds.has(prodId)) {
          initialAnonMap.set(prodId, `ASSEMBLY_${assemblyCounter++}`);
        } else {
          initialAnonMap.set(prodId, `PART_${partCounter++}`);
        }
      });

      itemData.forEach((data, itemId) => {
        const prefix = data.name.toLowerCase().includes("material")
          ? "MATERIAL"
          : "PROP_VALUE";
        initialAnonMap.set(itemId, `${prefix}_${propCounter++}`);
      });

      setAnonymizationMap(initialAnonMap);

      const childProducts = new Set<string>();
      productGraph.forEach((children) =>
        children.forEach((child) => childProducts.add(child)),
      );
      const rootProducts = Array.from(assemblyProductIds).filter(
        (id) => !childProducts.has(id),
      );
      const visualizationRoots =
        rootProducts.length > 0 ? rootProducts : Array.from(assemblyProductIds);

      const buildTree = (
        prodId: string,
        visited = new Set<string>(),
      ): TreeNode => {
        if (visited.has(prodId))
          return {
            id: prodId,
            originalName: prodToName.get(prodId) || "Unknown",
            isAssembly: assemblyProductIds.has(prodId),
            children: [],
            properties: productProperties.get(prodId) || [],
          };

        const newVisited = new Set(visited).add(prodId);
        const childrenIds = productGraph.get(prodId) || new Set();

        return {
          id: prodId,
          originalName: prodToName.get(prodId) || "Unknown",
          isAssembly: assemblyProductIds.has(prodId),
          children: Array.from(childrenIds).map((childId) =>
            buildTree(childId, newVisited),
          ),
          properties: productProperties.get(prodId) || [],
        };
      };

      const treeRoots = visualizationRoots.map((rootId) => buildTree(rootId));
      const looseParts = Array.from(allProductIds)
        .filter((id) => !assemblyProductIds.has(id) && !childProducts.has(id))
        .map((id) => ({
          id,
          originalName: prodToName.get(id) || "Unknown",
          isAssembly: false,
          children: [],
          properties: productProperties.get(id) || [],
        }));

      setTreeData([...treeRoots, ...looseParts]);

      setStats({
        partsFound: partCounter - 1,
        assembliesFound: assemblyCounter - 1,
        totalEntities: entities.length,
        relationsFound: relations.length,
        metadataFieldsFound: foundMetadata.length,
        propertiesFound: itemData.size,
        replacementsPerformed: 0,
        rawCounts: rawCounts,
      });

      await generateFileInternal(entities, initialAnonMap, foundMetadata);
      setProgress(100);
    } catch (err) {
      console.error(err);
      setError("Błąd parsowania. Sprawdź poprawność pliku STEP.");
    } finally {
      setIsProcessing(false);
    }
  };

  const generateFileInternal = async (
    entities: string[],
    currentAnonMap: Map<string, string>,
    currentMetadata: MetadataField[],
  ) => {
    let replacementsCount = 0;

    const newLines = entities.map((line) => {
      if (!line.startsWith("#")) {
        if (line.includes("FILE_NAME")) {
          const match = line.match(/FILE_NAME\s*\((.*)\)/);
          if (match) {
            const args = robustParseStepArgs(match[1]);
            const nameField = currentMetadata.find(
              (m) => m.key === "FILE_NAME.name",
            );
            const authorField = currentMetadata.find(
              (m) => m.key === "FILE_NAME.author",
            );
            const orgField = currentMetadata.find(
              (m) => m.key === "FILE_NAME.org",
            );
            const sysField = currentMetadata.find(
              (m) => m.key === "FILE_NAME.system",
            );

            if (nameField) args[0] = formatStepValue(nameField.value, false);
            if (authorField) args[2] = formatStepValue(authorField.value, true);
            if (orgField) args[3] = formatStepValue(orgField.value, true);
            if (sysField) args[5] = formatStepValue(sysField.value, false);

            return `FILE_NAME(${args.join(", ")});`;
          }
        }
        if (line.includes("FILE_DESCRIPTION")) {
          const match = line.match(/FILE_DESCRIPTION\s*\((.*)\)/);
          if (match) {
            const args = robustParseStepArgs(match[1]);
            const descField = currentMetadata.find(
              (m) => m.key === "FILE_DESCRIPTION.desc",
            );
            if (descField) args[0] = formatStepValue(descField.value, true);
            return `FILE_DESCRIPTION(${args.join(", ")});`;
          }
        }
      }

      const eqIndex = line.indexOf("=");
      if (eqIndex !== -1) {
        const idStr = line.substring(0, eqIndex).trim();
        const rest = line.substring(eqIndex + 1).trim();
        const id = extractId(idStr);

        if (id && currentAnonMap.has(id)) {
          const newValue = currentAnonMap.get(id)!;
          let newContent = null;
          let originalTypePrefix = "";

          const firstParen = rest.indexOf("(");
          const lastParen = rest.lastIndexOf(")");

          if (firstParen !== -1 && lastParen !== -1) {
            const content = rest.substring(firstParen + 1, lastParen);
            originalTypePrefix = rest.substring(0, firstParen + 1);

            // Agresywna podmiana wszystkich stringów dla wszystkich zmapowanych encji
            newContent = content.replace(/'(?:[^']|'')*'/g, `'${newValue}'`);
            replacementsCount++;

            if (newContent) {
              return `${idStr} = ${originalTypePrefix}${newContent});`;
            }
          }
        }
      }

      return line + ";";
    });

    setStats((prev) =>
      prev ? { ...prev, replacementsPerformed: replacementsCount } : null,
    );

    const resultText = newLines.join("\n");
    const blob = new Blob([resultText], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    setProcessedUrl(url);
    setIsDirty(false);
  };

  const handleRegenerate = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const text = await file.text();
      const entities = stepTokenizer(text);
      await generateFileInternal(entities, anonymizationMap, metadata);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNameChange = useCallback((id: string, newName: string) => {
    setAnonymizationMap((prev) => {
      const next = new Map(prev);
      next.set(id, newName);
      return next;
    });
    setIsDirty(true);
  }, []);

  const handleMetadataChange = useCallback((key: string, newValue: string) => {
    setMetadata((prev) =>
      prev.map((field) =>
        field.key === key ? { ...field, value: newValue } : field,
      ),
    );
    setIsDirty(true);
  }, []);

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const droppedFile = e.dataTransfer.files[0];
    if (
      droppedFile &&
      (droppedFile.name.toLowerCase().endsWith(".stp") ||
        droppedFile.name.toLowerCase().endsWith(".step"))
    ) {
      setFile(droppedFile);
      setProcessedUrl(null);
      setStats(null);
      setTreeData([]);
    } else {
      setError("Proszę upuścić plik .stp lub .step");
    }
  }, []);

  // Tabs Configuration
  const navItems = [
    { id: "process", label: "Eksport", icon: Download },
    { id: "tree", label: "Struktura", icon: Network },
    { id: "meta", label: "Metadane", icon: FileJson },
    { id: "debug", label: "Diag", icon: Activity },
  ];

  return (
    <div className="min-h-screen font-sans antialiased selection:bg-rose-500/30 bg-zinc-950 text-zinc-100">
      {/* Header */}
      <nav className="h-16 border-b border-zinc-800/60 bg-zinc-950/70 backdrop-blur-xl sticky top-0 z-50 px-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-300 to-rose-400 flex items-center justify-center text-zinc-900 shadow-lg shadow-rose-500/20">
            <Zap size={20} fill="currentColor" className="text-zinc-900" />
          </div>
          <div>
            <h1 className="font-bold text-zinc-200 tracking-tight text-lg leading-none">
              Step<span className="text-rose-400">Anon</span>
            </h1>
            <p className="text-[10px] text-zinc-500 font-mono tracking-wider">
              v9.0 ATOMIC
            </p>
          </div>
        </div>

        {stats && (
          <div className="flex items-center gap-1 bg-zinc-900/50 p-1 rounded-xl border border-zinc-800/50">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as any)}
                className={`
                        px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2
                        ${
                          activeTab === item.id
                            ? "bg-zinc-800 text-rose-300 shadow-sm"
                            : "text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50"
                        }
                     `}
              >
                <item.icon size={14} />
                {item.label}
              </button>
            ))}
          </div>
        )}
      </nav>

      {/* Content Area */}
      <main className="max-w-6xl mx-auto p-6 space-y-8 min-h-[calc(100vh-64px)] flex flex-col">
        {/* Main View: Upload & Process */}
        {(!stats || activeTab === "process") && (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {error && (
              <div className="bg-rose-950/30 text-rose-300 border border-rose-900/30 p-4 rounded-2xl flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <AlertCircle size={20} />
                  <span className="text-sm font-bold">{error}</span>
                </div>
                <button
                  onClick={() => setError(null)}
                  className="hover:text-white transition-colors"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Upload Zone */}
            {!processedUrl && !isProcessing && (
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={onDrop}
                className={`border-2 border-dashed rounded-2xl p-16 text-center transition-all cursor-pointer group
                      ${file ? "border-rose-500/50 bg-rose-500/5" : "border-zinc-700 hover:border-rose-500/50 hover:bg-zinc-900/30"}
                    `}
              >
                <input
                  type="file"
                  accept=".step,.stp"
                  onChange={(e) =>
                    e.target.files?.[0] && setFile(e.target.files[0])
                  }
                  className="hidden"
                  id="fileInput"
                />
                <label htmlFor="fileInput" className="cursor-pointer block">
                  <div className="w-20 h-20 mx-auto mb-6 bg-zinc-900 rounded-full flex items-center justify-center shadow-lg border border-zinc-800 group-hover:scale-110 transition-transform">
                    <Upload
                      className={`w-10 h-10 ${file ? "text-rose-400" : "text-zinc-500 group-hover:text-rose-400"}`}
                    />
                  </div>
                  {file ? (
                    <div>
                      <p className="font-bold text-zinc-200 text-xl mb-1">
                        {file.name}
                      </p>
                      <p className="text-zinc-500 font-mono text-xs">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                      <Badge variant="primary" className="mt-4">
                        Gotowy do analizy
                      </Badge>
                    </div>
                  ) : (
                    <div>
                      <p className="font-bold text-zinc-300 text-xl mb-2">
                        Przeciągnij plik STEP tutaj
                      </p>
                      <p className="text-zinc-500 text-sm">
                        Wykrywanie właściwości i anonimizacja (tryb Atomowy)
                      </p>
                    </div>
                  )}
                </label>
              </div>
            )}

            {/* Initial Action Button */}
            {file && !stats && !isProcessing && (
              <div className="flex justify-center">
                <Button
                  onClick={analyzeFile}
                  size="lg"
                  variant="primary"
                  icon={Flame}
                  className="w-full max-w-md"
                >
                  Rozpocznij Analizę
                </Button>
              </div>
            )}

            {/* Progress */}
            {isProcessing && (
              <Card className="max-w-md mx-auto text-center py-12">
                <div className="relative w-16 h-16 mx-auto mb-6">
                  <div className="absolute inset-0 rounded-full border-4 border-zinc-800"></div>
                  <div className="absolute inset-0 rounded-full border-4 border-t-rose-400 border-r-transparent border-b-transparent border-l-transparent animate-spin"></div>
                  <RefreshCw
                    className="absolute inset-0 m-auto text-rose-400 animate-pulse"
                    size={24}
                  />
                </div>
                <h3 className="text-lg font-bold text-zinc-200">
                  Przetwarzanie struktury...
                </h3>
                <p className="text-sm text-zinc-500 mt-2">
                  To może chwilę potrwać dla dużych plików.
                </p>
                <div className="w-full bg-zinc-800 h-1.5 mt-6 rounded-full overflow-hidden">
                  <div
                    className="bg-rose-400 h-full transition-all duration-300 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </Card>
            )}

            {/* Stats & Download */}
            {stats && !isProcessing && (
              <div className="space-y-8">
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <StatCard
                    icon={<Layers className="text-purple-400" />}
                    value={stats.assembliesFound}
                    label="Złożenia"
                  />
                  <StatCard
                    icon={<Cpu className="text-emerald-400" />}
                    value={stats.partsFound}
                    label="Części"
                  />
                  <StatCard
                    icon={<Tag className="text-rose-400" />}
                    value={stats.propertiesFound}
                    label="Właściwości"
                  />
                  <StatCard
                    icon={<FileJson className="text-amber-400" />}
                    value={stats.metadataFieldsFound}
                    label="Metadane"
                  />
                  <StatCard
                    icon={<FileText className="text-zinc-400" />}
                    value={stats.totalEntities}
                    label="Encje"
                  />
                </div>

                {isDirty ? (
                  <div className="bg-amber-500/10 border border-amber-500/20 p-6 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4 backdrop-blur-sm">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-amber-500/20 rounded-xl">
                        <AlertCircle className="w-6 h-6 text-amber-300" />
                      </div>
                      <div>
                        <h3 className="font-bold text-amber-200">
                          Wprowadzono zmiany
                        </h3>
                        <p className="text-sm text-amber-200/60">
                          Wymagana regeneracja pliku wynikowego.
                        </p>
                      </div>
                    </div>
                    <Button
                      onClick={handleRegenerate}
                      variant="primary"
                      icon={RefreshCw}
                    >
                      Zastosuj i Regeneruj
                    </Button>
                  </div>
                ) : (
                  <Card title="Gotowy plik" className="text-center py-10">
                    <div className="max-w-md mx-auto space-y-6">
                      <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
                        <Check className="w-10 h-10 text-emerald-400" />
                      </div>
                      <h2 className="text-2xl font-bold text-zinc-100">
                        Analiza zakończona sukcesem
                      </h2>
                      <p className="text-zinc-400 text-sm">
                        Wszystkie encje zostały przetworzone. Możesz pobrać plik
                        lub edytować nazwy w innych zakładkach.
                      </p>
                      <a
                        href={processedUrl || "#"}
                        download={`anon_${file?.name || "model.step"}`}
                        className="block"
                      >
                        <Button
                          variant="secondary"
                          size="lg"
                          className="w-full"
                          icon={Download}
                        >
                          Pobierz Plik STEP
                        </Button>
                      </a>
                    </div>
                  </Card>
                )}

                <div className="text-center pt-4">
                  <button
                    onClick={() => {
                      setFile(null);
                      setProcessedUrl(null);
                      setStats(null);
                      setTreeData([]);
                    }}
                    className="text-xs text-zinc-600 hover:text-rose-400 transition-colors uppercase tracking-widest font-bold"
                  >
                    Wyczyść sesję
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Metadata Editor Tab */}
        {stats && activeTab === "meta" && (
          <Card
            title="Edycja Nagłówka (Header)"
            action={
              isDirty && (
                <Button
                  onClick={handleRegenerate}
                  size="xs"
                  variant="primary"
                  icon={Save}
                >
                  Zapisz
                </Button>
              )
            }
          >
            <div className="grid gap-6">
              {metadata.map((field) => (
                <div key={field.key} className="group">
                  <div className="flex justify-between mb-2">
                    <label className="text-xs font-bold text-zinc-400 uppercase tracking-wide group-hover:text-zinc-200 transition-colors">
                      {field.label}
                    </label>
                    <span className="text-[10px] text-zinc-600 font-mono bg-zinc-900 px-2 py-0.5 rounded border border-zinc-800">
                      {field.key}
                    </span>
                  </div>
                  <div className="flex gap-4 items-start">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={field.value}
                        onChange={(e) =>
                          handleMetadataChange(field.key, e.target.value)
                        }
                        className="w-full px-4 py-3 bg-zinc-950/50 border border-zinc-800 rounded-xl text-zinc-200 focus:outline-none focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50 transition-all font-mono text-sm"
                      />
                      {field.isList && (
                        <p className="text-[10px] text-zinc-600 mt-1.5 ml-1">
                          Lista wartości oddzielona średnikami
                        </p>
                      )}
                    </div>
                    <div className="w-1/3 bg-zinc-900/50 p-3 rounded-xl border border-zinc-800/50 hidden md:block">
                      <p className="text-[10px] text-zinc-500 font-bold uppercase mb-1">
                        Oryginał
                      </p>
                      <p className="text-xs text-zinc-400 font-mono break-words">
                        {field.originalValue}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Tree Editor Tab */}
        {stats && activeTab === "tree" && (
          <div className="h-full flex flex-col">
            <div className="flex justify-between items-center mb-4 px-1">
              <p className="text-sm text-zinc-400 flex items-center gap-2">
                <Edit2 size={14} /> Kliknij w kolorowe pola, aby edytować.
              </p>
              {isDirty && (
                <Button
                  onClick={handleRegenerate}
                  size="sm"
                  variant="primary"
                  icon={Save}
                >
                  Zapisz Zmiany
                </Button>
              )}
            </div>
            <div className="bg-zinc-900/50 rounded-2xl border border-zinc-800/50 p-6 overflow-auto flex-grow shadow-inner">
              <ul className="space-y-1">
                {treeData.map((node) => (
                  <TreeItem
                    key={node.id}
                    node={node}
                    anonMap={anonymizationMap}
                    onNameChange={handleNameChange}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Debug Tab */}
        {stats && activeTab === "debug" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-full">
            <Card
              title="Top Encje (Raw Counts)"
              className="overflow-hidden flex flex-col h-full"
            >
              <div className="overflow-y-auto pr-2 max-h-[600px] space-y-1 custom-scrollbar">
                {Object.entries(stats.rawCounts)
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 50)
                  .map(([key, val]) => (
                    <div
                      key={key}
                      className="flex justify-between items-center p-2 rounded-lg hover:bg-zinc-800/50 transition-colors group"
                    >
                      <span className="text-xs font-mono text-zinc-400 group-hover:text-zinc-200">
                        {key}
                      </span>
                      <Badge variant="neutral">{val}</Badge>
                    </div>
                  ))}
              </div>
            </Card>
            <div className="space-y-6">
              <Card title="Status Anonimizacji">
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-zinc-950/50 rounded-xl border border-zinc-800">
                    <span className="text-sm text-zinc-400">
                      Właściwości Wykryte
                    </span>
                    <span className="text-lg font-bold text-zinc-100">
                      {stats.propertiesFound}
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-zinc-950/50 rounded-xl border border-zinc-800">
                    <span className="text-sm text-zinc-400">
                      Wykonane Podmiany
                    </span>
                    <span
                      className={`text-lg font-bold ${stats.replacementsPerformed > 0 ? "text-emerald-400" : "text-rose-400"}`}
                    >
                      {stats.replacementsPerformed}
                    </span>
                  </div>
                </div>
              </Card>
              <div className="p-5 bg-zinc-900/30 rounded-2xl border border-zinc-800/50 text-xs text-zinc-500 leading-relaxed">
                <p className="mb-2 font-bold text-zinc-300">
                  Strategia v9.0 (Atomic):
                </p>
                <ul className="list-disc pl-4 space-y-2">
                  <li>Skrypt ignoruje kontekst nazwy parametru.</li>
                  <li>
                    Każda zmapowana encja (Product lub Property) ma podmieniane{" "}
                    <span className="text-rose-400">WSZYSTKIE</span> stringi w
                    swojej definicji.
                  </li>
                  <li>
                    Naprawia to problem, gdy CAD traktuje klucz (np. "Material")
                    jako nazwę do wyświetlenia.
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

// --- Subkomponenty Wewnętrzne ---

const StatCard = ({
  icon,
  value,
  label,
}: {
  icon: React.ReactNode;
  value: number;
  label: string;
}) => (
  <div className="bg-zinc-900/40 border border-zinc-800/50 p-4 rounded-2xl hover:bg-zinc-900/60 hover:border-zinc-700/50 transition-all group flex flex-col items-center justify-center text-center">
    <div className="mb-2 p-2 bg-white/5 rounded-xl shadow-inner group-hover:scale-110 transition-transform">
      {icon}
    </div>
    <span className="text-2xl font-bold text-zinc-100">{value}</span>
    <span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">
      {label}
    </span>
  </div>
);

const TreeItem = ({
  node,
  anonMap,
  onNameChange,
}: {
  node: TreeNode;
  anonMap: Map<string, string>;
  onNameChange: (id: string, val: string) => void;
}) => {
  const [expanded, setExpanded] = useState(true);
  const hasChildren = node.children.length > 0;
  const currentName = anonMap.get(node.id) || "";

  return (
    <li className="ml-6 relative">
      {/* Linie łączące */}
      <div className="absolute -left-4 top-4 w-4 h-px bg-zinc-800"></div>
      <div className="absolute -left-4 top-0 h-full w-px bg-zinc-800"></div>

      <div className="flex flex-col py-2 relative">
        <div className="flex items-center gap-3">
          {hasChildren ? (
            <button
              onClick={() => setExpanded(!expanded)}
              className="w-5 h-5 flex items-center justify-center border border-zinc-700 bg-zinc-900 rounded text-[10px] text-zinc-400 hover:text-rose-400 hover:border-rose-500/50 transition-colors z-10"
            >
              {expanded ? "-" : "+"}
            </button>
          ) : (
            <span className="w-5 inline-block"></span>
          )}

          <div
            className={`flex items-center gap-3 px-3 py-1.5 rounded-xl border transition-all shadow-sm group
                        ${
                          node.isAssembly
                            ? "bg-zinc-900/80 border-purple-500/20 hover:border-purple-500/40"
                            : "bg-zinc-900/40 border-zinc-800 hover:border-zinc-700"
                        }
                    `}
          >
            <div
              title={`ID: #${node.id}`}
              className="cursor-help opacity-70 group-hover:opacity-100 transition-opacity"
            >
              {node.isAssembly ? (
                <Layers size={14} className="text-purple-400" />
              ) : (
                <Cpu size={14} className="text-emerald-400" />
              )}
            </div>

            <div className="flex flex-col border-r border-zinc-800 pr-3 mr-1 min-w-[120px]">
              <span className="text-[9px] text-zinc-600 font-mono leading-none mb-1 uppercase">
                Oryginał
              </span>
              <span
                className="text-xs font-medium text-zinc-400 max-w-[150px] truncate"
                title={node.originalName}
              >
                {node.originalName.replace(/'/g, "")}
              </span>
            </div>

            <div className="flex flex-col">
              <span className="text-[9px] text-rose-400/70 font-mono leading-none mb-1 uppercase flex items-center gap-1">
                Docelowa <Edit2 size={8} />
              </span>
              <input
                type="text"
                value={currentName}
                onChange={(e) => onNameChange(node.id, e.target.value)}
                className={`text-sm font-bold bg-transparent border-b border-transparent focus:border-rose-500/50 focus:outline-none px-0 py-0 min-w-[140px] transition-colors
                                    ${node.isAssembly ? "text-purple-300" : "text-emerald-300"}
                                    focus:text-rose-300
                                `}
              />
            </div>
          </div>
        </div>

        {/* Wyświetlanie właściwości (Materiały itp.) */}
        {node.properties.length > 0 && (
          <div className="ml-10 mt-2 space-y-1.5 border-l-2 border-zinc-800 pl-3">
            {node.properties.map((prop) => (
              <div
                key={prop.id}
                className="flex items-center gap-2 text-xs bg-zinc-900/30 p-1.5 rounded-lg border border-zinc-800/50 max-w-fit hover:border-zinc-700 transition-colors"
              >
                <Tag size={10} className="text-rose-400" />
                <span className="text-zinc-500 font-medium">{prop.name}:</span>
                <span className="text-zinc-600 line-through px-1 decoration-zinc-700">
                  {prop.value}
                </span>
                <span className="text-zinc-600">→</span>
                <input
                  type="text"
                  value={anonMap.get(prop.id) || ""}
                  onChange={(e) => onNameChange(prop.id, e.target.value)}
                  className="bg-transparent border-b border-zinc-700 text-rose-300 font-bold focus:outline-none focus:border-rose-500 w-32 text-xs py-0.5"
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {hasChildren && expanded && (
        <ul className="ml-2 pl-2 border-l border-transparent">
          {node.children.map((child, idx) => (
            <TreeItem
              key={`${child.id}-${idx}`}
              node={child}
              anonMap={anonMap}
              onNameChange={onNameChange}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

export default StepAnonymizer;
