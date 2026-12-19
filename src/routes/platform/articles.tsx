/** /platform/articles */
import { createFileRoute } from '@tanstack/react-router'
import { ArticlesPage } from '../../components/platform/ArticlesPage'

export const Route = createFileRoute('/platform/articles')({
  component: () => (
    <ArticlesPage />
  ),
})
