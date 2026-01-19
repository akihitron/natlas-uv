package pmx

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"math"
	"unicode/utf16"
)

type BinaryWriter struct {
	buf      bytes.Buffer
	encoding byte
}

func NewBinaryWriter() *BinaryWriter {
	return &BinaryWriter{}
}

func (w *BinaryWriter) SetEncoding(encoding byte) {
	w.encoding = encoding
}

func (w *BinaryWriter) Bytes() []byte {
	return w.buf.Bytes()
}

func (w *BinaryWriter) WriteInt8(value int8) {
	w.buf.WriteByte(byte(value))
}

func (w *BinaryWriter) WriteUint8(value byte) {
	w.buf.WriteByte(value)
}

func (w *BinaryWriter) WriteInt16(value int16) {
	b := make([]byte, 2)
	binary.LittleEndian.PutUint16(b, uint16(value))
	w.buf.Write(b)
}

func (w *BinaryWriter) WriteUint16(value uint16) {
	b := make([]byte, 2)
	binary.LittleEndian.PutUint16(b, value)
	w.buf.Write(b)
}

func (w *BinaryWriter) WriteInt32(value int32) {
	b := make([]byte, 4)
	binary.LittleEndian.PutUint32(b, uint32(value))
	w.buf.Write(b)
}

func (w *BinaryWriter) WriteUint32(value uint32) {
	b := make([]byte, 4)
	binary.LittleEndian.PutUint32(b, value)
	w.buf.Write(b)
}

func (w *BinaryWriter) WriteFloat32(value float32) {
	b := make([]byte, 4)
	binary.LittleEndian.PutUint32(b, float32ToBits(value))
	w.buf.Write(b)
}

func (w *BinaryWriter) WriteBytes(data []byte) {
	w.buf.Write(data)
}

func (w *BinaryWriter) WriteChars(s string) {
	w.buf.WriteString(s)
}

func (w *BinaryWriter) WriteIndex(value int32, size byte, unsigned bool) {
	switch size {
	case 1:
		if unsigned {
			w.WriteUint8(byte(value))
		} else {
			w.WriteInt8(int8(value))
		}
	case 2:
		if unsigned {
			w.WriteUint16(uint16(value))
		} else {
			w.WriteInt16(int16(value))
		}
	case 4:
		w.WriteInt32(value)
	default:
		panic(fmt.Sprintf("invalid index size: %d", size))
	}
}

func (w *BinaryWriter) WriteText(s string) {
	var data []byte
	if w.encoding == 0 {
		data = encodeUTF16LE(s)
	} else {
		data = []byte(s)
	}

	w.WriteInt32(int32(len(data)))
	w.WriteBytes(data)
}

func (w *BinaryWriter) WriteVec2(vec [2]float32) {
	w.WriteFloat32(vec[0])
	w.WriteFloat32(vec[1])
}

func (w *BinaryWriter) WriteVec3(vec [3]float32) {
	w.WriteFloat32(vec[0])
	w.WriteFloat32(vec[1])
	w.WriteFloat32(vec[2])
}

func (w *BinaryWriter) WriteVec4(vec [4]float32) {
	w.WriteFloat32(vec[0])
	w.WriteFloat32(vec[1])
	w.WriteFloat32(vec[2])
	w.WriteFloat32(vec[3])
}

func encodeUTF16LE(s string) []byte {
	runes := []rune(s)
	u16s := utf16.Encode(runes)
	data := make([]byte, len(u16s)*2)
	for i, u := range u16s {
		binary.LittleEndian.PutUint16(data[i*2:], u)
	}
	return data
}

func float32ToBits(f float32) uint32 {
	return math.Float32bits(f)
}
