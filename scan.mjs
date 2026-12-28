import { Project, SyntaxKind } from "ts-morph";

const project = new Project();
project.addSourceFilesAtPaths("../demo-app/src/**/*.tsx");

for (const file of project.getSourceFiles()) {
  const tags = [
    ...file.getDescendantsOfKind(SyntaxKind.JsxOpeningElement),
    ...file.getDescendantsOfKind(SyntaxKind.JsxSelfClosingElement),
  ];
  for (const tag of tags) {
    const name = tag.getTagNameNode().getText();
    if (["button", "input"].includes(name))
      console.log(name, file.getBaseName(), tag.getStartLineNumber());
  }
}
