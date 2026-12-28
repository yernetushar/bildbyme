import { relative } from 'path'
import { Project, SyntaxKind } from 'ts-morph'

export function scanRepo(folder: string) {
  const project = new Project()
  project.addSourceFilesAtPaths(`${folder.replace(/\\/g, '/')}/src/**/*.{tsx,jsx}`)

  return project.getSourceFiles().flatMap((file) =>
    [
      ...file.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
      ...file.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)
    ]
      .map((tag) => ({
        element: tag.getTagNameNode().getText(),
        file: relative(folder, file.getFilePath()),
        line: tag.getStartLineNumber()
      }))
      .filter((item) => ['button', 'input', 'select', 'textarea'].includes(item.element))
  )
}
