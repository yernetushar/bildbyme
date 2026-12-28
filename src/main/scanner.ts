import { readFileSync } from 'fs'
import { join, relative } from 'path'
import { Project, SyntaxKind } from 'ts-morph'

export function scanRepo(folder: string): { element: string; file: string; line: number }[] {
  const root = folder.replace(/\\/g, '/')
  const project = new Project()
  project.addSourceFilesAtPaths(`${root}/src/**/*.{tsx,jsx}`)
  const elements = project.getSourceFiles().flatMap((file) =>
    [
      ...file.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
      ...file.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement)
    ]
      .map((tag) => ({
        element: tag.getTagNameNode().getText(),
        file: relative(folder, file.getFilePath()),
        line: tag.getStartLineNumber()
      }))
      .filter((i) => ['button', 'input', 'select', 'textarea'].includes(i.element))
  )
  const styles = project.addSourceFilesAtPaths(`${root}/src/**/*.css`)
  const colors = styles.flatMap((file) =>
    readFileSync(join(file.getFilePath()), 'utf8')
      .split('\n')
      .flatMap((text, n) =>
        (text.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|font-family[^;}]*/gi) ?? []).map((element) => ({
          element,
          file: relative(folder, file.getFilePath()),
          line: n + 1
        }))
      )
  )
  return [...elements, ...colors]
}
