/*
 * Checks that every strictNullChecks error is marked as a known, existing error, so that we can stop new ones being
 * introduced while we fix the existing ones, without having to turn strictNullChecks on in tsconfig.json.
 *
 * A known error is marked by putting a `strictNullChecks-todo` comment, followed by ` -- ` and a reason, on the line
 * immediately above the line that has the error (either on a line of its own, or at the end of that line). For example:
 *
 *   strictNullChecks-todo -- The API says this is nullable but we know it's always set here
 *
 * (with `//` before it; excluded here so that this script doesn't catch itself). The ` -- ` separator follows the
 * convention ESLint uses for giving a reason in its directive comments, e.g. `eslint-disable-next-line no-console --
 * reason`.
 *
 * The check fails if:
 *
 * - a line has a strictNullChecks error but no marker above it (a new error: please fix it)
 * - a marker is above a line that no longer has an error (the error was fixed: please delete the marker)
 * - a marker has no reason
 *
 * Unlike `@ts-expect-error`, a marker only affects this check, so the normal typecheck still reports any other kind of
 * error on the same line.
 *
 * How it's meant to be used: run it as part of `npm run typecheck`, only once the normal typecheck (without
 * strictNullChecks) has passed. This check doesn't look at what kind of error tsc reports; it just compiles with
 * strictNullChecks turned on and treats every error as a strictNullChecks error. That's only true if there are no other
 * errors, so if you run it on its own while there are ordinary type errors, it'll report those as strictNullChecks
 * errors too.
 *
 * Limitations:
 *
 * - A marker covers its whole line, so a new strictNullChecks error on a line that already has a marker isn't caught.
 * - Markers have to stay directly above their line. Errors are reported against the line where they start, so a marker
 *   needs to go above that line, not above the start of the statement. If reformatting moves the error to a different
 *   line from its marker, the check fails until the marker is moved.
 *
 * Usage:
 *   node script/strict-null-checks-markers.ts                # check
 *   node script/strict-null-checks-markers.ts --add-markers "<reason>"  # add a marker above every unmarked error
 */

import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'

const marker = '// strictNullChecks-todo'
const addMarkersIndex = process.argv.indexOf('--add-markers')
const addMarkersReason = addMarkersIndex === -1 ? undefined : process.argv[addMarkersIndex + 1]

if (addMarkersIndex !== -1 && !addMarkersReason) {
  process.stderr.write('Usage: --add-markers "<reason>"\n')
  process.exit(2)
}

const tsc = spawnSync('npx', ['tsc', '--noEmit', '--pretty', 'false', '--listFiles', '--strictNullChecks'], {
  encoding: 'utf8',
})
const outputLines = `${tsc.stdout}${tsc.stderr}`.split('\n')

const programFiles = outputLines
  .filter(line => line.startsWith('/') && !line.includes('/node_modules/'))
  .map(file => relative(process.cwd(), file))

const errors = outputLines.flatMap(line => {
  const match = line.match(/^(.+)\((\d+),\d+\): error TS\d+: /)
  return match ? [{ fullLine: line, file: match[1], line: Number(match[2]) }] : []
})

if (tsc.status !== 0 && errors.length === 0) {
  process.stderr.write(`tsc failed without reporting any errors in files:\n${outputLines.join('\n')}`)
  process.exit(2)
}

// The marker can be on a line of its own, or at the end of a line (Prettier sometimes moves it there, e.g. in ternaries)
const markerWithReason = /(^|\s)\/\/ strictNullChecks-todo -- \S/
const markerWithoutReason = /(^|\s)\/\/ strictNullChecks-todo\s*(--\s*)?$/
const isMarker = (line: string | undefined) => line !== undefined && markerWithReason.test(line)

const unmarkedErrors: typeof errors = []
const staleMarkers: string[] = []
const markersWithoutReason: string[] = []
const unmarkedLinesByFile = new Map<string, Set<number>>()

programFiles.forEach(file => {
  const lines = readFileSync(file, 'utf8').split('\n')
  const errorsInFile = errors.filter(error => error.file === file)
  const errorLines = new Set(errorsInFile.map(error => error.line))

  errorsInFile.forEach(error => {
    if (!isMarker(lines[error.line - 2])) {
      unmarkedErrors.push(error)
      unmarkedLinesByFile.set(file, (unmarkedLinesByFile.get(file) ?? new Set()).add(error.line))
    }
  })

  // Formatted like tsc's errors (so that editors and terminals can link to them), followed by the marked line
  const describeMarker = (index: number) =>
    `${file}(${index + 1},${lines[index].indexOf(marker) + 1}): ${(lines[index + 1] ?? '').trim()}`

  lines.forEach((line, index) => {
    if (markerWithoutReason.test(line)) {
      markersWithoutReason.push(describeMarker(index))
    }
    // The marked line is the next one, i.e. line number `index + 2`
    if (isMarker(line) && !errorLines.has(index + 2)) {
      staleMarkers.push(describeMarker(index))
    }
  })
})

if (addMarkersReason) {
  unmarkedLinesByFile.forEach((lineNumbers, file) => {
    const lines = readFileSync(file, 'utf8').split('\n')
    Array.from(lineNumbers)
      .sort((a, b) => b - a)
      .forEach(lineNumber => {
        const indentation = lines[lineNumber - 1].match(/^\s*/)?.[0] ?? ''
        lines.splice(lineNumber - 1, 0, `${indentation}${marker} -- ${addMarkersReason}`)
      })
    writeFileSync(file, lines.join('\n'))
  })
  const count = Array.from(unmarkedLinesByFile.values()).reduce((total, lineNumbers) => total + lineNumbers.size, 0)
  process.stdout.write(`Added ${count} markers to ${unmarkedLinesByFile.size} files.\n`)
  process.exit(0)
}

if (unmarkedErrors.length > 0) {
  process.stderr.write(
    `New strictNullChecks errors. Please fix them (or, as a last resort, put \`${marker} -- <reason>\` on the line above):\n\n` +
      `${unmarkedErrors.map(error => error.fullLine).join('\n')}\n\n`,
  )
}

if (staleMarkers.length > 0) {
  process.stderr.write(
    `These \`${marker}\` markers are above lines that no longer have a strictNullChecks error. ` +
      `Thank you for fixing them! Please delete the markers:\n\n${staleMarkers.join('\n')}\n\n`,
  )
}

if (markersWithoutReason.length > 0) {
  process.stderr.write(
    `These \`${marker}\` markers need a reason, in the form \`${marker} -- <reason>\`:\n\n${markersWithoutReason.join('\n')}\n\n`,
  )
}

if (unmarkedErrors.length > 0 || staleMarkers.length > 0 || markersWithoutReason.length > 0) {
  process.exit(1)
}

process.stdout.write(`All ${errors.length} strictNullChecks errors are marked.\n`)
