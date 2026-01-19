export class BinaryWriter {
    private chunks: Uint8Array[] = [];
    private encoding: number = 0;

    setEncoding(encoding: number): void {
        this.encoding = encoding;
    }

    getBuffer(): Uint8Array {
        const totalLength = this.chunks.reduce(
            (sum, chunk) => sum + chunk.length,
            0
        );
        const result = new Uint8Array(totalLength);
        let offset = 0;
        for (const chunk of this.chunks) {
            result.set(chunk, offset);
            offset += chunk.length;
        }
        return result;
    }

    writeInt8(value: number): void {
        const buffer = new ArrayBuffer(1);
        new DataView(buffer).setInt8(0, value);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeUint8(value: number): void {
        const buffer = new ArrayBuffer(1);
        new DataView(buffer).setUint8(0, value);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeInt16(value: number): void {
        const buffer = new ArrayBuffer(2);
        new DataView(buffer).setInt16(0, value, true);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeUint16(value: number): void {
        const buffer = new ArrayBuffer(2);
        new DataView(buffer).setUint16(0, value, true);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeInt32(value: number): void {
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setInt32(0, value, true);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeUint32(value: number): void {
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setUint32(0, value, true);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeFloat32(value: number): void {
        const buffer = new ArrayBuffer(4);
        new DataView(buffer).setFloat32(0, value, true);
        this.chunks.push(new Uint8Array(buffer));
    }

    writeBytes(bytes: Uint8Array): void {
        this.chunks.push(bytes);
    }

    writeChars(str: string): void {
        const bytes = new Uint8Array(str.length);
        for (let i = 0; i < str.length; i++) {
            bytes[i] = str.charCodeAt(i);
        }
        this.writeBytes(bytes);
    }

    writeIndex(value: number, size: number, unsigned: boolean = false): void {
        switch (size) {
            case 1:
                if (unsigned) {
                    this.writeUint8(value);
                } else {
                    this.writeInt8(value);
                }
                break;
            case 2:
                if (unsigned) {
                    this.writeUint16(value);
                } else {
                    this.writeInt16(value);
                }
                break;
            case 4:
                this.writeInt32(value);
                break;
            default:
                throw new Error(`Invalid index size: ${size}`);
        }
    }

    writeText(str: string): void {
        let bytes: Uint8Array;

        if (this.encoding === 0) {
            bytes = this.encodeUtf16LE(str);
        } else {
            bytes = this.encodeUtf8(str);
        }

        this.writeInt32(bytes.length);
        this.writeBytes(bytes);
    }

    private encodeUtf16LE(str: string): Uint8Array {
        const bytes = new Uint8Array(str.length * 2);
        for (let i = 0; i < str.length; i++) {
            const code = str.charCodeAt(i);
            bytes[i * 2] = code & 0xff;
            bytes[i * 2 + 1] = (code >> 8) & 0xff;
        }
        return bytes;
    }

    private encodeUtf8(str: string): Uint8Array {
        const encoder = new TextEncoder();
        return encoder.encode(str);
    }

    writeVec2(vec: [number, number]): void {
        this.writeFloat32(vec[0]);
        this.writeFloat32(vec[1]);
    }

    writeVec3(vec: [number, number, number]): void {
        this.writeFloat32(vec[0]);
        this.writeFloat32(vec[1]);
        this.writeFloat32(vec[2]);
    }

    writeVec4(vec: [number, number, number, number]): void {
        this.writeFloat32(vec[0]);
        this.writeFloat32(vec[1]);
        this.writeFloat32(vec[2]);
        this.writeFloat32(vec[3]);
    }
}
