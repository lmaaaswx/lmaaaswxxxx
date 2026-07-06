import fs from "fs";
import os from "os";
import path from "path";
import { promisify } from "util";
import { execFile } from "child_process";
import { v4 as uuidv4 } from "uuid";

const execFileAsync = promisify(execFile);

export default async function compile(code) {
  const id = uuidv4();

  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "cpp-compiler-"));

  const cppFile = path.join(tempDir, `${id}.cpp`);

  // Windows needs .exe
  const exeFile =
    process.platform === "win32"
      ? path.join(tempDir, `${id}.exe`)
      : path.join(tempDir, id);

  try {
    // Save source code
    fs.writeFileSync(cppFile, code, "utf8");

    // Compile
    try {
      await execFileAsync("g++", ["-std=c++17", cppFile, "-o", exeFile], {
        maxBuffer: 1024 * 1024,
      });
    } catch (error) {
      return {
        success: false,
        type: "Compilation Error",
        error: error.stderr || error.message,
      };
    }

    // Run executable
    try {
      const { stdout } = await execFileAsync(exeFile, [], {
        timeout: 5000,
        maxBuffer: 1024 * 1024,
      });

      return {
        success: true,
        output: stdout,
      };
    } catch (error) {
      // Program exceeded timeout
      if (error.killed || error.signal === "SIGTERM") {
        return {
          success: false,
          type: "Timeout",
          error: "Execution exceeded 5 seconds.",
        };
      }

      // Runtime error
      return {
        success: false,
        type: "Runtime Error",
        error: error.stderr || error.message,
      };
    }
  } catch (error) {
    return {
      success: false,
      type: "Server Error",
      error: error.message,
    };
  } finally {
    // Delete temp files
    try {
      fs.rmSync(tempDir, {
        recursive: true,
        force: true,
      });
    } catch {}
  }
}
