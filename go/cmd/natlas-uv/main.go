package main

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"

	"github.com/johndoe/natlas-uv/pkg/atlas"
	"github.com/johndoe/natlas-uv/pkg/pmx"
	"github.com/johndoe/natlas-uv/pkg/transform"
)

func main() {
	if len(os.Args) < 4 {
		printUsage()
		os.Exit(1)
	}

	pmxPath := os.Args[1]
	atlasTexturePath := os.Args[2]
	atlasJSONPath := os.Args[3]

	pmxDir := filepath.Dir(pmxPath)
	pmxBaseName := strings.TrimSuffix(filepath.Base(pmxPath), filepath.Ext(pmxPath))
	outputPath := filepath.Join(pmxDir, pmxBaseName+"_atlas.pmx")

	fmt.Println("PMX Atlas UV Remapper (Go)")
	fmt.Println("==========================")
	fmt.Printf("Input PMX: %s\n", pmxPath)
	fmt.Printf("Atlas Texture: %s\n", atlasTexturePath)
	fmt.Printf("Atlas JSON: %s\n", atlasJSONPath)
	fmt.Printf("Output: %s\n", outputPath)
	fmt.Println()

	fmt.Println("Loading PMX file...")
	pmxData, err := os.ReadFile(pmxPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error reading PMX file: %v\n", err)
		os.Exit(1)
	}

	model, err := pmx.Parse(pmxData)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error parsing PMX file: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("  Model: %s\n", model.ModelInfo.NameLocal)
	fmt.Printf("  Vertices: %d\n", len(model.Vertices))
	fmt.Printf("  Faces: %d\n", len(model.Faces))
	fmt.Printf("  Textures: %d\n", len(model.Textures))
	fmt.Printf("  Materials: %d\n", len(model.Materials))
	fmt.Println()

	fmt.Println("Loading atlas definition...")
	atlasDef, err := atlas.Load(atlasJSONPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "Error loading atlas JSON: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("  Atlas size: %dx%d\n", atlasDef.AtlasSize.Width, atlasDef.AtlasSize.Height)
	fmt.Printf("  Texture entries: %d\n", len(atlasDef.Textures))
	fmt.Println()

	relativeAtlasPath := computeRelativeTexturePath(pmxPath, atlasTexturePath)
	fmt.Printf("Relative atlas path for PMX: %s\n", relativeAtlasPath)
	fmt.Println()

	fmt.Println("Remapping UV coordinates...")
	result := transform.RemapUVCoordinates(model, atlasDef, relativeAtlasPath)
	fmt.Printf("  Remapped materials: %d\n", result.RemappedMaterials)
	fmt.Printf("  Skipped materials: %d\n", result.SkippedMaterials)
	fmt.Printf("  Transformed vertices: %d\n", result.TransformedVertices)
	fmt.Println()

	fmt.Println("Serializing PMX file...")
	outputData := pmx.Serialize(model)

	fmt.Println("Writing output file...")
	if err := os.WriteFile(outputPath, outputData, 0644); err != nil {
		fmt.Fprintf(os.Stderr, "Error writing output file: %v\n", err)
		os.Exit(1)
	}

	fmt.Printf("Output written to: %s\n", outputPath)
	fmt.Printf("Output size: %d bytes\n", len(outputData))
	fmt.Println()
	fmt.Println("Done!")
}

func printUsage() {
	fmt.Println("PMX Atlas UV Remapper (Go)")
	fmt.Println()
	fmt.Println("Usage:")
	fmt.Println("  natlas-uv <original.pmx> <atlas_texture.png> <uv.json>")
	fmt.Println()
	fmt.Println("Arguments:")
	fmt.Println("  <original.pmx>      Path to the original PMX file")
	fmt.Println("  <atlas_texture.png> Path to the atlas texture file")
	fmt.Println("  <uv.json>           Path to the atlas UV definition JSON file")
	fmt.Println()
	fmt.Println("Output:")
	fmt.Println("  Creates <original>_atlas.pmx in the same directory as the input file")
}

func computeRelativeTexturePath(pmxPath, atlasTexturePath string) string {
	pmxAbsPath, _ := filepath.Abs(pmxPath)
	pmxDir := filepath.Dir(pmxAbsPath)
	atlasAbsPath, _ := filepath.Abs(atlasTexturePath)

	relPath, err := filepath.Rel(pmxDir, atlasAbsPath)
	if err != nil {
		return atlasTexturePath
	}

	return strings.ReplaceAll(relPath, "\\", "/")
}
