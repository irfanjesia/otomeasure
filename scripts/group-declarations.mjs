import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import ts from 'typescript'

const mode = process.argv[2] ?? '--check'

if (!['--check', '--write'].includes(mode) || process.argv.length > 3) {
  console.error('Usage: node scripts/group-declarations.mjs [--check|--write]')
  process.exit(2)
}

function* sourceFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  )) {
    const path = join(directory, entry.name)

    if (entry.isDirectory()) {
      yield* sourceFiles(path)
    } else if (
      entry.isFile() &&
      /\.tsx?$/.test(entry.name) &&
      !/\.(?:d|test|spec)\.tsx?$/.test(entry.name)
    ) {
      yield path
    }
  }
}

function declarationGroup(statement) {
  if (!ts.isVariableStatement(statement)) return null

  const declarations = statement.declarationList.declarations

  if (declarations.length !== 1) return null

  const initializer = declarations[0].initializer

  if (!initializer || !ts.isCallExpression(initializer)) return null

  const callee = initializer.expression

  const name = ts.isIdentifier(callee)
    ? callee.text
    : ts.isPropertyAccessExpression(callee) &&
        ts.isIdentifier(callee.expression) &&
        callee.expression.text === 'React'
      ? callee.name.text
      : null

  if (!name || !/^use[A-Z0-9]/.test(name)) return null
  if (name === 'useState' || name === 'useReducer') return 'state'
  if (name === 'useRef') return 'ref'
  if (name === 'useMemo') return 'memo'
  if (name === 'useCallback') return 'callback'
  if (name === 'useContext') return 'context'

  if (
    [
      'useEffect',
      'useLayoutEffect',
      'useInsertionEffect',
      'useImperativeHandle',
      'useId',
      'useDebugValue',
      'useTransition',
      'useDeferredValue',
      'useSyncExternalStore',
      'useActionState',
      'useOptimistic',
    ].includes(name)
  ) {
    return name
  }

  return 'custom-hook'
}

function groupDeclarations(path, source) {
  const tree = ts.createSourceFile(path, source, ts.ScriptTarget.Latest, true)

  if (tree.parseDiagnostics.length > 0) {
    throw new Error(`Cannot parse ${path}`)
  }

  const edits = []

  function visit(node) {
    if (ts.isBlock(node)) {
      for (let index = 1; index < node.statements.length; index++) {
        const previous = node.statements[index - 1]
        const current = node.statements[index]
        const group = declarationGroup(previous)

        if (!group || group !== declarationGroup(current)) continue

        const start = previous.end
        const end = current.getStart(tree)
        const gap = source.slice(start, end)

        // Only remove blank lines. Never touch comments or same-line statements.
        const match = gap.match(/^[\t ]*(\r?\n)(?:[\t ]*\r?\n)+([\t ]*)$/)

        if (match) {
          edits.push({
            start,
            end,
            text: match[1] + match[2],
          })
        }
      }
    }

    ts.forEachChild(node, visit)
  }

  visit(tree)

  let result = source

  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end)
  }

  return { result, count: edits.length }
}

let files = 0
let groups = 0

for (const path of sourceFiles('src')) {
  const source = readFileSync(path, 'utf8')
  const { result, count } = groupDeclarations(path, source)

  if (!count) continue

  files++
  groups += count

  console.log(`${relative('.', path)}: ${count} adjustment(s)`)

  if (mode === '--write') {
    writeFileSync(path, result, 'utf8')
  }
}

console.log(`${mode}: ${groups} adjustment(s) across ${files} file(s).`)

if (mode === '--check' && files > 0) {
  process.exitCode = 1
}
