#!/usr/bin/env node
import { format, run, safe } from '../src/cli.js'

try {
  const result = await run(process.argv.slice(2))
  console.log(format(result))
} catch (error) {
  console.error('6529-agent · ' + safe(error.message))
  process.exitCode = 1
}
