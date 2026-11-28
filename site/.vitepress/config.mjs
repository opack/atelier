import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitepress'

// The plugin manifest is the single source of truth for the version shown on the site.
const manifestUrl = new URL('../../plugins/atelier/.claude-plugin/plugin.json', import.meta.url)

function readPluginVersion() {
  let version
  try {
    version = JSON.parse(readFileSync(manifestUrl, 'utf8')).version
  } catch (error) {
    throw new Error(`Version d’atelier illisible dans plugins/atelier/.claude-plugin/plugin.json : ${error.message}`)
  }
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) {
    throw new Error(`Version d’atelier invalide dans plugins/atelier/.claude-plugin/plugin.json : ${JSON.stringify(version)} (attendu : X.Y.Z)`)
  }
  return version
}

const version = readPluginVersion()

export default defineConfig({
  lang: 'fr-FR',
  title: 'atelier',
  description: 'Une méthode artisanale pour développer avec l’IA : chantiers, spec signée, tests d’abord, revue indépendante, bilan.',
  base: '/atelier/',
  cleanUrls: true,
  lastUpdated: true,
  themeConfig: {
    version,
    nav: [
      { text: 'Démarrage rapide', link: '/guide/demarrage-rapide' },
      { text: 'La méthode', link: '/fondations/principes' },
      { text: 'Référence', link: '/reference/commandes' },
      // activeMatch matches no page: the entry is a label, not a section to highlight.
      { text: `v${version}`, link: '/projet/installation#mettre-a-jour', activeMatch: '^$' },
    ],
    sidebar: [
      {
        text: 'Commencer',
        items: [
          { text: 'Pourquoi atelier ?', link: '/guide/pourquoi' },
          { text: 'Démarrage rapide', link: '/guide/demarrage-rapide' },
          { text: 'Vue d’ensemble du cycle', link: '/guide/vue-ensemble' },
        ],
      },
      {
        text: 'Les fondations',
        items: [
          { text: 'Principes', link: '/fondations/principes' },
          { text: 'Le chantier', link: '/fondations/chantier' },
          { text: 'Types de chantier', link: '/fondations/types' },
          { text: 'La trace : dossier de chantier', link: '/fondations/trace' },
        ],
      },
      {
        text: 'Le cycle d’un chantier',
        items: [
          { text: '1. Intention : écrire la spec', link: '/cycle/intention' },
          { text: '2. Signature', link: '/cycle/signature' },
          { text: '3. Conception', link: '/cycle/conception' },
          { text: '4. Tests d’abord (TDD)', link: '/cycle/tests' },
          { text: '5. Implémentation', link: '/cycle/implementation' },
          { text: '6. Revue', link: '/cycle/revue' },
          { text: '7. Clôture : bilan et verdict', link: '/cycle/cloture' },
          { text: 'Amender la spec', link: '/cycle/amendement' },
          { text: 'Corriger un bug : la voie rapide', link: '/cycle/correction' },
          { text: 'Urgence : le débrayage', link: '/cycle/debrayage' },
        ],
      },
      {
        text: 'Préparer le projet',
        items: [
          { text: 'Installer atelier', link: '/projet/installation' },
          { text: 'Écrire le CLAUDE.md', link: '/projet/claude-md' },
          { text: 'Règles, mémoire et décisions', link: '/projet/contexte' },
          { text: 'Deux niveaux de gouvernance', link: '/projet/gouvernance' },
        ],
      },
      {
        text: 'Travailler avec l’agent',
        items: [
          { text: 'Modes, modèles et effort', link: '/agent/modes' },
          { text: 'Sessions et worktrees', link: '/agent/sessions' },
          { text: 'Relire du code généré', link: '/agent/revue' },
          { text: 'Ce qui reste humain', link: '/agent/responsabilites' },
        ],
      },
      {
        text: 'Au-delà du solo',
        items: [
          { text: 'En équipe', link: '/equipe/equipe' },
          { text: 'Chez un client ou en entreprise', link: '/equipe/entreprise' },
          { text: 'Mesurer', link: '/equipe/mesure' },
        ],
      },
      {
        text: 'Référence',
        items: [
          { text: 'Commandes', link: '/reference/commandes' },
          { text: 'Hooks et configuration', link: '/reference/configuration' },
          { text: 'Templates', link: '/reference/templates' },
          { text: 'Garanties et limites', link: '/reference/limites' },
          { text: 'Nomenclature des identifiants', link: '/reference/nomenclature' },
          { text: 'Glossaire', link: '/reference/glossaire' },
        ],
      },
    ],
    outline: { level: [2, 3], label: 'Sur cette page' },
    docFooter: { prev: 'Précédent', next: 'Suivant' },
    lastUpdated: { text: 'Mis à jour le' },
    returnToTopLabel: 'Haut de page',
    sidebarMenuLabel: 'Menu',
    darkModeSwitchLabel: 'Thème',
    lightModeSwitchTitle: 'Passer au thème clair',
    darkModeSwitchTitle: 'Passer au thème sombre',
    skipToContentLabel: 'Aller au contenu',
    notFound: { title: 'PAGE INTROUVABLE', quote: 'Cette page n’existe pas, ou plus.', linkLabel: 'Retour à l’accueil', linkText: 'Retour à l’accueil' },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Rechercher', buttonAriaLabel: 'Rechercher' },
          modal: {
            displayDetails: 'Afficher la liste détaillée',
            resetButtonTitle: 'Effacer la recherche',
            backButtonTitle: 'Fermer la recherche',
            noResultsText: 'Aucun résultat pour',
            footer: {
              selectText: 'choisir',
              selectKeyAriaLabel: 'Entrée',
              navigateText: 'naviguer',
              navigateUpKeyAriaLabel: 'Flèche haut',
              navigateDownKeyAriaLabel: 'Flèche bas',
              closeText: 'fermer',
              closeKeyAriaLabel: 'Échap',
            },
          },
        },
      },
    },
    socialLinks: [{ icon: 'github', link: 'https://github.com/opack/atelier' }],
    editLink: { pattern: 'https://github.com/opack/atelier/edit/main/site/:path', text: 'Proposer une modification' },
    footer: { message: 'Inspiré des principes de gouvernance de Solario et des bonnes pratiques Anthropic pour le développement agentique.' },
  },
})
