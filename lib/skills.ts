/** Skills the built-in analyser recognises: display name, plus other ways people write it. */
const SKILLS: Record<string, string[]> = {
  Python: [], JavaScript: ['js'], TypeScript: ['ts'], Java: [], 'C++': ['cpp'], 'C#': ['csharp'], PHP: [], Go: ['golang'], Rust: [], Kotlin: [], Swift: [], SQL: [],
  React: ['react.js', 'reactjs'], 'React Native': [], 'Next.js': ['nextjs'], Angular: [], 'Vue.js': ['vue', 'vuejs'], 'Node.js': ['node', 'nodejs'], Express: ['express.js'], NestJS: ['nest.js'],
  FastAPI: [], Django: [], Flask: [], 'Spring Boot': ['spring'], Symfony: [], Laravel: [], '.NET': ['dotnet'], 'Tailwind CSS': ['tailwind', 'tailwindcss'], HTML: ['html5'], CSS: ['css3'], GraphQL: [], 'REST APIs': ['rest api', 'restful'],
  PostgreSQL: ['postgres'], MySQL: [], MongoDB: [], Redis: [], Supabase: [], Firebase: [], Elasticsearch: [],
  Docker: [], Kubernetes: ['k8s'], AWS: ['amazon web services'], Azure: [], 'Google Cloud': ['gcp'], Terraform: [], Linux: [], Git: ['github', 'gitlab'], Jenkins: [], 'CI/CD': ['github actions', 'continuous integration'],
  'Machine Learning': ['ml'], 'Deep Learning': [], NLP: ['natural language processing'], 'Computer Vision': [], LLMs: ['llm', 'large language models'], RAG: ['retrieval-augmented generation'], PyTorch: [], TensorFlow: [], 'scikit-learn': ['sklearn'], pandas: [], NumPy: [],
  'Power BI': ['powerbi'], Tableau: [], Excel: [], Spark: ['pyspark'], Airflow: [], Figma: [], Agile: [], Scrum: [], Jira: [],
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// Look-arounds instead of \b, which does not work next to "+", "#" or "." (C++, C#, .NET).
const MATCHERS = Object.entries(SKILLS).map(([name, aliases]) => ({
  name,
  regex: new RegExp(`(?<![\\w+#.])(?:${[name, ...aliases].map(escapeRegex).join('|')})(?![\\w+#]|\\.\\w)`, name === 'Go' ? '' : 'i'),
}))

export function findSkills(text: string): string[] {
  return MATCHERS.filter(({ regex }) => regex.test(text)).map(({ name }) => name)
}
