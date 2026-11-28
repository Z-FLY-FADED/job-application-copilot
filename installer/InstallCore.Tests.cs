using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using JobFill.Setup;

static class InstallerTests {
    static int checks;
    static void Assert(bool result, string name) { if (!result) throw new Exception(name); checks++; Console.WriteLine("PASS " + name); }
    static void Reject(Action action, string name) { bool rejected = false; try { action(); } catch { rejected = true; } Assert(rejected, name); }
    static byte[] Archive(string path) {
        using (var output = new MemoryStream()) {
            using (var zip = new ZipArchive(output, ZipArchiveMode.Create, true)) {
                var entry = zip.CreateEntry(path); using (var stream = new StreamWriter(entry.Open())) stream.Write("invalid");
            }
            return output.ToArray();
        }
    }
    static int Main(string[] args) {
        try {
            string root = Path.GetFullPath(args[1]); Directory.CreateDirectory(root);
            byte[] zip = File.ReadAllBytes(args[0]); string hash = InstallCore.Hash(zip);
            var package = InstallCore.Validate(zip, hash, args[2]);
            Assert(package.Count > 10 && package.Any(f => f.RelativePath == "manifest.json"), "embedded archive identity/version and file inventory");
            var corrupt = (byte[])zip.Clone(); corrupt[30] ^= 1;
            Reject(delegate { InstallCore.Validate(corrupt, hash, args[2]); }, "corrupt package fails SHA-256 before writing");
            Reject(delegate { InstallCore.Validate(zip, hash, "0.0.0"); }, "mismatched release version is rejected");
            byte[] traversal = Archive("extension/../../escape.txt");
            Reject(delegate { InstallCore.Validate(traversal, InstallCore.Hash(traversal), args[2]); }, "ZIP traversal is rejected even with matching archive hash");
            Reject(delegate { InstallCore.SafePath(root, "../../escape.txt"); }, "resolved destination cannot escape selected root");
            string target = Path.Combine(root, "安装目录 with spaces"), backup = Path.Combine(root, "backup-first");
            var first = InstallCore.Install(package, target, backup);
            Assert(!first.Updated && first.Files == package.Count, "first install prepares files without administrator access or browser mutation");
            Assert(package.All(f => File.ReadAllBytes(InstallCore.SafePath(target, f.RelativePath)).SequenceEqual(f.Data)), "every prepared file matches the embedded package");
            string notes = Path.Combine(target, "personal-notes.txt"); File.WriteAllText(notes, "keep local notes");
            string engine = Path.Combine(target, "engine.js"); File.WriteAllText(engine, "previous engine");
            var update = InstallCore.Install(package, target, Path.Combine(root, "backup-update"));
            Assert(update.Updated && update.Target == target && File.ReadAllText(Path.Combine(update.Backup, "engine.js")) == "previous engine", "update retains the original path and backs up replaced files");
            Assert(File.ReadAllText(notes) == "keep local notes", "unrelated local files remain unchanged");
            File.WriteAllText(engine, "rollback original");
            var before = Directory.GetFiles(target, "*", SearchOption.AllDirectories).ToDictionary(f => f, File.ReadAllBytes);
            var modified = new List<PackageFile> { new PackageFile { RelativePath = "new-test-file.txt", Data = Encoding.UTF8.GetBytes("temporary") }, new PackageFile { RelativePath = "engine.js", Data = Encoding.UTF8.GetBytes("replace") } };
            Reject(delegate { InstallCore.Install(modified, target, Path.Combine(root, "backup-rollback"), delegate(int count) { if (count == 2) throw new IOException("simulated copy failure"); }); }, "copy failure is surfaced");
            Assert(before.All(pair => File.ReadAllBytes(pair.Key).SequenceEqual(pair.Value)) && !File.Exists(Path.Combine(target, "new-test-file.txt")), "failed update restores originals and removes only newly written files");
            string unrelated = Path.Combine(root, "unrelated"); Directory.CreateDirectory(unrelated); File.WriteAllText(Path.Combine(unrelated, "keep.txt"), "keep");
            Reject(delegate { InstallCore.Install(package, unrelated, Path.Combine(root, "backup-unrelated")); }, "nonempty unrelated directory is rejected");
            Assert(File.ReadAllText(Path.Combine(unrelated, "keep.txt")) == "keep", "rejected directory remains untouched");
            Reject(delegate { InstallCore.Install(package, target, Path.Combine(target, "nested-backup")); }, "backup directory cannot be inside extension directory");
            Console.WriteLine("TOTAL " + checks); return 0;
        } catch (Exception error) { Console.Error.WriteLine(error); return 1; }
    }
}
