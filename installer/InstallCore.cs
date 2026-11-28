using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Security.Cryptography;
using System.Web.Script.Serialization;

namespace JobFill.Setup {
    public sealed class PackageFile {
        public string RelativePath;
        public byte[] Data;
    }
    public sealed class InstallResult {
        public string Target;
        public string Backup;
        public int Files;
        public bool Updated;
    }
    public static class InstallCore {
        public static string Hash(byte[] bytes) {
            using (var sha = SHA256.Create()) return BitConverter.ToString(sha.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant();
        }
        static Dictionary<string, object> Manifest(byte[] bytes) {
            return new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(System.Text.Encoding.UTF8.GetString(bytes));
        }
        static bool IsJobFill(Dictionary<string, object> manifest) {
            return manifest != null && manifest.ContainsKey("name") && (string)manifest["name"] == "求职快填" && manifest.ContainsKey("manifest_version") && Convert.ToInt32(manifest["manifest_version"]) == 3;
        }
        public static List<PackageFile> Validate(byte[] zip, string expectedHash, string expectedVersion) {
            if (!String.Equals(Hash(zip), expectedHash, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("安装包 SHA-256 校验失败 / Package hash mismatch.");
            var files = new List<PackageFile>();
            var names = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
            long total = 0;
            using (var memory = new MemoryStream(zip)) using (var archive = new ZipArchive(memory, ZipArchiveMode.Read)) {
                foreach (var entry in archive.Entries) {
                    if (entry.FullName.EndsWith("/")) continue;
                    if (!entry.FullName.StartsWith("extension/", StringComparison.Ordinal) || entry.FullName.Contains("\\") || (entry.ExternalAttributes >> 16 & 0xF000) == 0xA000) throw new InvalidDataException("不支持的安装包路径 / Unsupported archive path.");
                    string relative = entry.FullName.Substring(10);
                    if (String.IsNullOrWhiteSpace(relative) || relative.Split('/').Any(p => p == ".." || p == "." || p.Contains(":") || p.TrimEnd(' ', '.') != p) || !names.Add(relative)) throw new InvalidDataException("安装包包含重复或不安全的路径 / Unsafe archive path.");
                    total += entry.Length;
                    if (total > 50 * 1024 * 1024 || files.Count >= 512) throw new InvalidDataException("安装包超出大小限制 / Package exceeds limits.");
                    using (var input = entry.Open()) using (var output = new MemoryStream()) { input.CopyTo(output); files.Add(new PackageFile { RelativePath = relative, Data = output.ToArray() }); }
                }
            }
            var manifestFile = files.SingleOrDefault(f => f.RelativePath == "manifest.json");
            if (manifestFile == null) throw new InvalidDataException("安装包缺少 manifest.json.");
            var manifest = Manifest(manifestFile.Data);
            if (!IsJobFill(manifest) || !manifest.ContainsKey("version") || (string)manifest["version"] != expectedVersion) throw new InvalidDataException("插件名称或版本不匹配 / Extension identity or version mismatch.");
            return files;
        }
        public static string SafePath(string root, string relative) {
            string fullRoot = Path.GetFullPath(root).TrimEnd(Path.DirectorySeparatorChar) + Path.DirectorySeparatorChar;
            string target = Path.GetFullPath(Path.Combine(fullRoot, relative.Replace('/', Path.DirectorySeparatorChar)));
            if (!target.StartsWith(fullRoot, StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("目标路径越界 / Path escapes installation directory.");
            return target;
        }
        static void RejectLinks(string target) {
            string current = Path.GetFullPath(target);
            while (!String.IsNullOrEmpty(current)) {
                if ((Directory.Exists(current) || File.Exists(current)) && (File.GetAttributes(current) & FileAttributes.ReparsePoint) != 0) throw new IOException("请选择不含符号链接的本地目录 / Choose a local directory without symbolic links.");
                current = Path.GetDirectoryName(current);
            }
        }
        public static InstallResult Install(List<PackageFile> files, string target, string backup, Action<int> afterCopy = null) {
            target = Path.GetFullPath(target).TrimEnd(Path.DirectorySeparatorChar);
            backup = Path.GetFullPath(backup).TrimEnd(Path.DirectorySeparatorChar);
            if (target.StartsWith("\\\\") || String.Equals(target, Path.GetPathRoot(target).TrimEnd(Path.DirectorySeparatorChar), StringComparison.OrdinalIgnoreCase)) throw new IOException("请选择本地插件文件夹 / Choose a local extension folder.");
            if (backup.StartsWith(target + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || target.StartsWith(backup + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase) || String.Equals(target, backup, StringComparison.OrdinalIgnoreCase)) throw new IOException("备份和插件目录不能互相包含 / Backup and installation directories must be separate.");
            RejectLinks(target); RejectLinks(backup);
            bool updated = Directory.Exists(target) && Directory.EnumerateFileSystemEntries(target).Any();
            if (updated) {
                string oldManifest = SafePath(target, "manifest.json");
                if (!File.Exists(oldManifest) || !IsJobFill(Manifest(File.ReadAllBytes(oldManifest)))) throw new IOException("这个目录不是求职快填。请选择空目录，或原插件中包含 manifest.json 的目录。 / Choose an empty folder or the existing JobFill extension folder.");
            }
            var originals = new Dictionary<string, byte[]>();
            foreach (var file in files) {
                string dest = SafePath(target, file.RelativePath); RejectLinks(dest);
                originals[dest] = File.Exists(dest) ? File.ReadAllBytes(dest) : null;
            }
            Directory.CreateDirectory(target);
            if (updated) {
                Directory.CreateDirectory(backup);
                foreach (var file in files) {
                    byte[] old = originals[SafePath(target, file.RelativePath)];
                    if (old == null) continue;
                    string dest = SafePath(backup, file.RelativePath); Directory.CreateDirectory(Path.GetDirectoryName(dest)); File.WriteAllBytes(dest, old);
                }
            }
            var written = new List<string>();
            try {
                foreach (var file in files) {
                    string dest = SafePath(target, file.RelativePath);
                    Directory.CreateDirectory(Path.GetDirectoryName(dest));
                    written.Add(dest); File.WriteAllBytes(dest, file.Data);
                    if (!File.ReadAllBytes(dest).SequenceEqual(file.Data)) throw new IOException("写入验证失败 / Written file verification failed.");
                    if (afterCopy != null) afterCopy(written.Count);
                }
            } catch {
                foreach (string dest in written.AsEnumerable().Reverse()) {
                    if (originals[dest] == null) { if (File.Exists(dest)) File.Delete(dest); }
                    else File.WriteAllBytes(dest, originals[dest]);
                }
                throw;
            }
            return new InstallResult { Target = target, Backup = updated ? backup : null, Files = files.Count, Updated = updated };
        }
    }
}
