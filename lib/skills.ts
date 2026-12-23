/**
 * The skills that the app recognises, by field. "Name: another way to write it, another".
 * The list was built from the skills in 583 job ads (see scripts/evaluate-skills.mjs) and completed by hand, with French names.
 * A name that starts with "=" must be written with the same capitals, because it is also an ordinary word ("go", "excel").
 */
const FIELDS = {
  development: `Python|JavaScript: js, ecmascript|TypeScript: ts|Java|C++: cpp|C#: csharp|C language: C programming, langage C, =C/C++|PHP|=Go: Golang, golang|=Rust|Kotlin|=Swift: SwiftUI|Ruby: ruby on rails|Scala|R language: R programming, RStudio, langage R, =Python and R, =R and Python, =Python/R, =R/Python|=Dart|Perl|SQL: t-sql, pl/sql|Bash: shell scripting, shell script|PowerShell|VBA
    |React: react.js, reactjs|React Native|=Expo|Flutter|Next.js: nextjs|Angular: angularjs|Vue.js: vue, vuejs|Svelte: sveltekit|Node.js: node, nodejs|=Express: express.js, expressjs|NestJS: nest.js|FastAPI|Django|Flask|Spring Boot: =Spring, spring framework|Symfony|Laravel|.NET: dotnet, asp.net|Tailwind CSS: tailwind, tailwindcss|HTML: html5|CSS: css3, sass, scss|GraphQL|REST APIs: rest api, restful, api rest, web services|WordPress|Shopify|=Unity|Android: android studio|iOS: xcode
    |Microservices: microservice architecture|Unit testing: tests unitaires, junit, pytest, jest, vitest|Selenium|Playwright|Cypress|Test automation: automated testing, automatisation des tests|Embedded systems: embedded software, systèmes embarqués|=Qt`,
  data: `PostgreSQL: postgres|MySQL: mariadb|MongoDB|Redis|SQL Server: mssql, ms sql|=Oracle: oracle database|Supabase|Firebase: firestore|Elasticsearch: elastic stack|Snowflake|BigQuery|Databricks|Data warehousing: data warehouse, entrepôt de données|ETL: elt, ssis|dbt|=Spark: pyspark, apache spark|Airflow|Kafka|Hadoop|Data modeling: data modelling, modélisation des données|Data governance: data management, gouvernance des données
    |Data analysis: data analytics, analyse de données, analyse des données|Data visualization: data visualisation, visualisation de données|Statistics: statistical analysis, statistiques|Power BI: powerbi|Tableau: tableau desktop|=Looker|=Excel: ms excel, microsoft excel, advanced excel, pivot tables, tableaux croisés|Google Analytics: ga4|SAS|SPSS|Business intelligence: informatique décisionnelle
    |Machine Learning: ml, apprentissage automatique|Deep Learning: apprentissage profond|NLP: natural language processing|Computer Vision: vision par ordinateur|LLMs: llm, large language models|Generative AI: genai, ia générative|RAG: retrieval-augmented generation|LangChain|PyTorch|TensorFlow: keras|scikit-learn: sklearn|pandas|NumPy|MLOps: mlflow|OpenCV|Time series: séries temporelles|A/B testing: ab testing`,
  systems: `Docker: conteneurisation|Kubernetes: k8s|AWS: amazon web services|Azure: microsoft azure|Google Cloud: gcp|Terraform|Ansible|Jenkins|CI/CD: github actions, gitlab ci, continuous integration, intégration continue|=Git: github, gitlab, bitbucket|Linux: ubuntu, red hat|Windows Server|Active Directory|VMware|Networking: network administration, network configuration, administration réseau, tcp/ip, dns, dhcp, network infrastructure, network services|Cybersecurity: cyber security, data security, information security, cybersécurité, sécurité informatique|Network security: firewalls, pare-feu|ITIL: itsm|ServiceNow: service now|IT support: technical support, help desk, helpdesk, desktop support, support technique|Disaster recovery|Monitoring: grafana, prometheus, datadog|System administration: systems administration, administration système|Microsoft 365: office 365, o365|SharePoint`,
  design: `Figma|Adobe Photoshop: photoshop|Adobe Illustrator: illustrator|InDesign|Premiere Pro: adobe premiere|After Effects|=Canva|UX design: user experience, ux research|UI design: user interface design|Prototyping: wireframing, wireframes, prototypage|Graphic design: graphisme|Video editing: montage vidéo|3D modeling: 3d modelling, modélisation 3d, blender|AutoCAD|SolidWorks|CATIA`,
  management: `Project management: gestion de projet, gestion de projets, chef de projet|Agile: agile methodologies, méthodes agiles|Scrum: scrum master|Kanban|Jira|Confluence|=Asana|=Trello|=Notion|MS Project: microsoft project|PMP: pmp certification|Product management: product owner, product manager, gestion de produit|Program management: gestion de programme|Change management: conduite du changement|Risk management: gestion des risques, risk assessment|Process improvement: continuous improvement, amélioration continue|Lean: six sigma, lean management|Vendor management: supplier management, gestion des fournisseurs|Stakeholder management|Business analysis: business analyst, analyse fonctionnelle|Strategic planning: planification stratégique|Quality assurance: quality control, contrôle qualité, assurance qualité|ISO 9001`,
  finance: `Accounting: comptabilité, bookkeeping|Financial analysis: variance analysis, financial management, analyse financière|Financial reporting: financial statements, reporting financier|Financial modeling: financial modelling, modélisation financière|Budgeting: budget management, budget preparation, gestion budgétaire|Forecasting: financial forecasting, prévisions financières|FP&A: financial planning|Auditing: internal audit, audit interne|Internal controls: contrôle interne|GAAP: us gaap|IFRS|Tax: taxation, tax preparation, fiscalité|Accounts payable: comptabilité fournisseurs|Accounts receivable: comptabilité clients|Payroll: payroll processing, paie, gestion de la paie|Cost accounting: cost analysis, contrôle de gestion|Cash management: cash flow management, trésorerie|Treasury|Invoicing: facturation, billing|=SAP: sap fico, sap erp|NetSuite|QuickBooks|=Sage|ERP: erp systems, hyperion|CPA|CFA|Due diligence|Portfolio management|Compliance: regulatory compliance, conformité réglementaire|KYC: aml, anti-money laundering`,
  sales: `Sales: b2b sales, vente, outside sales, inside sales|Business development: développement commercial|Lead generation: prospecting, prospection|Cold calling: phoning|Account management: key account management, gestion de comptes, grands comptes|Negotiation: contract negotiation, négociation|CRM: crm software, crm systems, customer relationship management|Salesforce|HubSpot|Customer service: customer support, service client, relation client|Customer success|Sales forecasting: pipeline management|Retail: retail sales, commerce de détail|Merchandising: visual merchandising|Cash handling: pos systems, encaissement|E-commerce: ecommerce|Market research: market analysis, étude de marché, études de marché`,
  marketing: `Marketing|Digital marketing: marketing digital, online marketing|SEO: search engine optimization, référencement naturel|SEA: google ads, adwords, ppc|Social media: social media marketing, community management, réseaux sociaux|Content marketing: content creation, création de contenu|Copywriting: rédaction web|Email marketing: mailchimp, emailing|Branding: brand management|Public relations: relations publiques, relations presse|Event planning: event management, événementiel`,
  people: `Recruiting: recruitment, talent acquisition, recrutement|Onboarding: employee onboarding|Employee relations: relations sociales|Performance management|Training: training and development, formation du personnel, employee training|Benefits administration: compensation and benefits, employee benefits|HRIS: hris systems, sirh|Workday|=ADP|Employment law: employment laws, labor laws, labor law, fmla, labour law, droit du travail|Workforce planning: succession planning, gpec|Talent management: talent development, gestion des talents|HR management: human resources management, hr policies, hr administration, gestion des ressources humaines|Coaching: mentoring, mentorship|Team management: people management, management d'équipe, gestion d'équipe`,
  operations: `Supply chain: supply chain management, chaîne logistique|Logistics: logistique|Inventory management: stock management, gestion des stocks|Procurement: purchasing, achats|Warehouse: warehousing, gestion d'entrepôt|Forklift: cariste, caces|Manufacturing: production industrielle|Maintenance: preventive maintenance, maintenance industrielle|Electrical: electrical installation, électricité, électricien|Plumbing: plomberie|Welding: soudure|HVAC: climatisation|Construction: btp|Health and safety: osha, hse, safety training, sécurité au travail|HACCP: food safety, hygiène alimentaire|Cooking: cuisine professionnelle|Driving licence: driver's license, driving license, permis b|Cleaning: nettoyage`,
  care: `Nursing: registered nurse, infirmier, infirmière|Patient care: soins aux patients|First aid: cpr, premiers secours|Clinical research: clinical trials, essais cliniques|Pharmacy: pharmacie|Medical coding: icd-10|Childcare: petite enfance|Teaching: enseignement, lesson planning|Tutoring: soutien scolaire|Social work: travail social|Translation: traduction|Contract management: contract law, droit des contrats|Legal research: recherche juridique|GDPR: rgpd, data protection|Data entry: saisie de données|Technical writing: technical documentation, rédaction technique|Microsoft Office: ms office, =MS Word, microsoft word, office suite, microsoft office suite, pack office|=PowerPoint: microsoft powerpoint`,
} as const

/** Knowing one of these helps with the others, so it counts for half. */
const CLOSE = `React,Vue.js,Angular,Svelte|React,React Native,Next.js|React Native,Flutter,Android,iOS|Express,NestJS,Node.js|FastAPI,Django,Flask|Symfony,Laravel,PHP|Java,Kotlin,Spring Boot|C#,.NET|JavaScript,TypeScript|PostgreSQL,MySQL,SQL Server,Oracle|PostgreSQL,Supabase|MongoDB,Firebase|SQL,PostgreSQL,MySQL,SQL Server,Oracle|Snowflake,BigQuery,Databricks,Data warehousing
|Spark,Hadoop,Databricks|ETL,dbt,Airflow|AWS,Azure,Google Cloud|Terraform,Ansible|Docker,Kubernetes|Jenkins,CI/CD|Power BI,Tableau,Looker,Business intelligence|Data analysis,Statistics,Excel|PyTorch,TensorFlow,Deep Learning|Machine Learning,scikit-learn,Deep Learning|LLMs,RAG,Generative AI,LangChain,NLP|Computer Vision,OpenCV|Selenium,Playwright,Cypress,Test automation|Figma,UI design,UX design,Prototyping|Adobe Photoshop,Adobe Illustrator,InDesign,Graphic design,Canva
|Premiere Pro,After Effects,Video editing|AutoCAD,SolidWorks,CATIA|Agile,Scrum,Kanban|Jira,Asana,Trello,MS Project|SAP,NetSuite,ERP|QuickBooks,Sage|GAAP,IFRS|Accounting,Accounts payable,Accounts receivable,Financial reporting|Financial analysis,Financial modeling,FP&A,Forecasting,Budgeting|Auditing,Internal controls|Sales,Business development,Account management|Lead generation,Cold calling|CRM,Salesforce,HubSpot|SEO,SEA|Digital marketing,Social media,Content marketing
|Customer service,Customer success|HRIS,Workday,ADP|Supply chain,Logistics,Procurement,Inventory management|Microsoft Office,Excel,PowerPoint,Microsoft 365|Networking,Network security|Cybersecurity,Network security|IT support,System administration,Active Directory`

export type Field = keyof typeof FIELDS

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '[ -]').replace(/^React$/, 'React(?![ -]Native)')
// Look-arounds instead of \b, which does not work next to "+", "#" or "." (C++, C#, .NET), or next to an accent.
const matcher = (names: string[], flags: string) => (names.length ? new RegExp(`(?<![\\p{L}\\p{N}+#.&])(?:${names.map(escapeRegex).join('|')})(?![\\p{L}\\p{N}+#&]|\\.\\p{L})`, flags) : null)

const SKILLS = Object.entries(FIELDS).flatMap(([field, list]) =>
  list.split('|').map((entry) => {
    const [name, others = ''] = entry.trim().split(/:\s+/)
    const all = [name, ...others.split(',').map((s) => s.trim()).filter(Boolean)]
    const exact = all.filter((s) => s.startsWith('=')).map((s) => s.slice(1))
    return { name: name.replace(/^=/, ''), field: field as Field, exact: matcher(exact, 'u'), any: matcher(all.filter((s) => !s.startsWith('=')), 'iu') }
  })
)
const FIELD_OF = new Map(SKILLS.map((s) => [s.name, s.field]))
const NEAR = new Map<string, Set<string>>()
for (const group of CLOSE.split('|')) {
  const names = group.trim().split(',')
  for (const n of names) NEAR.set(n, new Set([...(NEAR.get(n) ?? []), ...names.filter((x) => x !== n)]))
}

export const SKILL_COUNT = SKILLS.length
export const ALL_SKILLS = SKILLS.map((s) => s.name)

export function findSkills(text: string): string[] {
  return SKILLS.filter(({ exact, any }) => exact?.test(text) || any?.test(text)).map(({ name }) => name)
}

export const fieldOf = (skill: string): Field | undefined => FIELD_OF.get(skill)

/** The skill in `mine` that is closest to `wanted`, when one is. */
export const closeTo = (wanted: string, mine: string[]): string | undefined => mine.find((s) => NEAR.get(wanted)?.has(s))

/** Every way to write a skill, in small letters. */
export const KNOWN_NAMES = new Set(
  Object.values(FIELDS).flatMap((list) =>
    list.split('|').flatMap((entry) => {
      const [name, others = ''] = entry.trim().split(/:\s+/)
      return [name, ...others.split(',')].map((s) => s.trim().replace(/^=/, '').toLowerCase()).filter(Boolean)
    })
  )
)
