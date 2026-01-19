# PMX Atlas UV Remapper

A tool that replaces PMX material textures with atlas textures and transforms the corresponding vertex UV coordinates.

## Features

- Parse PMX 2.0/2.1 files
- Load atlas definition from JSON
- Transform UV coordinates based on atlas mapping
- Serialize modified PMX files
- Available as CLI (TypeScript/Go) and GUI (Electron)

## Usage

### GUI (Electron)

```bash
npm install
npm run electron
```

Drag & drop your files onto the drop zones or click to select:
1. **PMX File** - Your original model file
2. **Atlas Texture** - The combined texture image
3. **Atlas JSON** - UV mapping definition

### CLI - TypeScript

```bash
node --experimental-strip-types src/main.ts <original.pmx> <atlas_texture.png> <uv.json>
```

### CLI - Go

```bash
cd go
go build -o natlas-uv ./cmd/natlas-uv
./natlas-uv <original.pmx> <atlas_texture.png> <uv.json>
```

## Arguments

| Argument | Description |
|----------|-------------|
| `<original.pmx>` | Path to the original PMX file |
| `<atlas_texture.png>` | Path to the atlas texture file |
| `<uv.json>` | Path to the atlas UV definition JSON file |

## Output

Creates `<original>_atlas.pmx` in the same directory as the input file.

## Atlas JSON Format

```json
{
  "atlasSize": {
    "width": 1024,
    "height": 1024
  },
  "textures": [
    {
      "name": "texture1.png",
      "originalSize": { "width": 256, "height": 256 },
      "position": { "x": 0, "y": 0 },
      "size": { "width": 256, "height": 256 },
      "uv": {
        "offsetU": 0.0,
        "offsetV": 0.0,
        "scaleU": 0.25,
        "scaleV": 0.25
      }
    }
  ]
}
```

## UV Transform Formula

```
newU = originalU * scaleU + offsetU
newV = originalV * scaleV + offsetV
```

## Requirements

- **TypeScript**: Node.js >= 22.6.0
- **Go**: Go >= 1.22

## License

MIT
