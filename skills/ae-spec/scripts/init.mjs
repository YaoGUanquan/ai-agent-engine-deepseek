#!/usr/bin/env node
import { cpSync, lstatSync, mkdirSync, realpathSync, renameSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { newSpec, validateSpec } from '../assets/editor/core/model.mjs'

try {
  const args = process.argv.slice(2)
  const positional = []
  let outputRoot
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--output-root') {
      if (outputRoot !== undefined || !args[i + 1] || args[i + 1].startsWith('--')) throw Error('--output-root requires one directory')
      outputRoot = args[++i]
    } else if (args[i].startsWith('--')) {
      throw Error(`Unknown option: ${args[i]}`)
    } else positional.push(args[i])
  }
  const [name, title = name] = positional
  if (!name || !/^[\p{L}\p{N}][\p{L}\p{N}_-]{0,63}$/u.test(name) || positional.length > 2) {
    throw Error('Usage: node init.mjs <workspace-name> [title] [--output-root <directory>]')
  }
  const model = validateSpec(newSpec(title))
  const parent = resolve(outputRoot ?? join('ae', 'spec'))
  mkdirSync(parent, { recursive: true })
  const root = join(realpathSync(parent), name)
  // lstat also refuses dangling links. Creating the leaf exclusively closes the
  // check/create race without ever copying into an existing workspace.
  try {
    lstatSync(root)
    throw Error('工作区已存在，请在原目录继续编辑')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  try {
    mkdirSync(root)
  } catch (error) {
    if (error.code === 'EEXIST') throw Error('工作区已存在，请在原目录继续编辑')
    throw error
  }
  cpSync(fileURLToPath(new URL('../assets/editor', import.meta.url)), root, { recursive: true, force: false, errorOnExist: true })
  renameSync(join(root, 'dependency-lock.json'), join(root, 'package-lock.json'))
  renameSync(join(root, 'gitignore.template'), join(root, '.gitignore'))
  for (const part of ['assets', 'catalog']) mkdirSync(join(root, part))
  writeFileSync(join(root, 'spec.json'), JSON.stringify(model, null, 2) + '\n', { flag: 'wx' })
  console.log(root)
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
