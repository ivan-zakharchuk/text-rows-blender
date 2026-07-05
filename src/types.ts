export type ColumnFormat = 'auto' | 'lines' | 'json'

export type Column = {
  id: string
  name: string
  raw: string
  format: ColumnFormat
  path: string
}

export type Parsed = {
  items: unknown[]
  detected: 'json' | 'lines' | 'empty'
  error?: string
  wrappedObject?: boolean
}

export type OutputFormat = 'json' | 'lines'
