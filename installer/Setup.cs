using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Text;
using System.Windows.Forms;
using System.Web.Script.Serialization;

namespace JobFill.Setup {
    static class Program {
        public static List<PackageFile> Package() {
            using (var input = Assembly.GetExecutingAssembly().GetManifestResourceStream("JobFill.ExtensionZip")) using (var output = new MemoryStream()) {
                if (input == null) throw new InvalidDataException("安装资源缺失 / Missing embedded package.");
                input.CopyTo(output); return InstallCore.Validate(output.ToArray(), BuildInfo.Hash, BuildInfo.Version);
            }
        }
        public static string BackupPath() {
            return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "JobFill", "Backups", DateTime.UtcNow.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N"));
        }
        [STAThread]
        static int Main(string[] args) {
            try {
                // Explicit headless verification and extraction modes are used only by build tests.
                if (args.Length > 0) {
                    if (args.Length == 1 && args[0] == "--verify") { Package(); return 0; }
                    if (args.Length == 4 && args[0] == "--extract-to" && args[2] == "--result-file") {
                        var result = InstallCore.Install(Package(), args[1], args[1] + "-backup");
                        File.WriteAllText(args[3], new JavaScriptSerializer().Serialize(result), new UTF8Encoding(false)); return 0;
                    }
                    return 2;
                }
                Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false); Application.Run(new SetupWindow()); return 0;
            } catch (Exception error) {
                if (args.Length == 0) MessageBox.Show(error.Message, "求职快填 · JobFill", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
        }
    }
    sealed class SetupWindow : Form {
        readonly TextBox target = new TextBox();
        readonly Label status = new Label();
        readonly Button install = new Button();
        readonly RadioButton edge = new RadioButton();
        readonly RadioButton chrome = new RadioButton();
        bool english;
        readonly List<Action> translate = new List<Action>();
        string T(string zh, string en) { return english ? en : zh; }
        void TextFor(Control control, string zh, string en) { translate.Add(delegate { control.Text = T(zh, en); }); }
        Label Caption(int y, int height, string zh, string en) {
            var label = new Label { Left = 28, Top = y, Width = 612, Height = height, ForeColor = Color.FromArgb(52, 72, 65) }; TextFor(label, zh, en); Controls.Add(label); return label;
        }
        public SetupWindow() {
            Text = "求职快填 · JobFill " + BuildInfo.Version;
            ClientSize = new Size(668, 530); MinimumSize = Size; MaximumSize = Size; MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen; BackColor = Color.FromArgb(247, 250, 247); Font = new Font("Segoe UI", 10);
            Caption(28, 35, "求职快填  " + BuildInfo.Version, "JobFill  " + BuildInfo.Version).Font = new Font("Segoe UI", 20, FontStyle.Bold);
            Caption(78, 48, "准备插件文件，再由你在浏览器中确认加载。\n无需 Node.js、管理员权限或联网下载其他组件。", "Prepare the extension, then confirm loading it in your browser.\nNo Node.js, administrator access or additional downloads required.");
            var language = new Button { Left = 532, Top = 28, Width = 108, Height = 30, Text = "English / 中文" }; language.Click += delegate { english = !english; foreach (var action in translate) action(); }; Controls.Add(language);
            edge.SetBounds(30, 142, 210, 28); chrome.SetBounds(260, 142, 210, 28); edge.Checked = true;
            edge.Text = "Microsoft Edge"; chrome.Text = "Google Chrome"; Controls.Add(edge); Controls.Add(chrome);
            Caption(188, 25, "插件目录（更新时请选择原加载目录，以保留扩展身份）", "Extension folder (select the original folder when updating)");
            target.SetBounds(28, 218, 488, 30); target.Text = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "JobFill", "Extension"); Controls.Add(target);
            var browse = new Button { Left = 526, Top = 217, Width = 114, Height = 31 }; TextFor(browse, "选择目录…", "Browse…"); Controls.Add(browse);
            browse.Click += delegate { using (var dialog = new FolderBrowserDialog { SelectedPath = target.Text, Description = T("选择空目录，或现有求职快填的加载目录", "Select an empty folder or your existing JobFill folder") }) if (dialog.ShowDialog() == DialogResult.OK) target.Text = dialog.SelectedPath; };
            Caption(270, 90, "文件准备后：\n1. 在打开的浏览器安装页开启“开发人员模式”。\n2. 点击“加载已解压的扩展”，粘贴插件目录并选中。\n已有安装：保留原目录，在浏览器中刷新扩展。", "After preparation:\n1. Enable Developer mode on the browser's extensions page.\n2. Click Load unpacked and choose the copied extension folder.\nUpdating: retain the original directory and reload the extension.");
            install.SetBounds(28, 380, 332, 42); install.BackColor = Color.FromArgb(30, 103, 80); install.ForeColor = Color.White; install.FlatStyle = FlatStyle.Flat; TextFor(install, "准备安装并打开浏览器安装页", "Prepare files and open browser setup"); Controls.Add(install);
            install.Click += Prepare;
            status.SetBounds(28, 438, 612, 72); status.ForeColor = Color.FromArgb(42, 85, 67); Controls.Add(status);
            TextFor(status, "资料仍保存在原浏览器中。安装助手不读取、导入或上传个人资料。", "Profiles remain in your browser. This helper does not read, import or upload personal data.");
            foreach (var action in translate) action();
        }
        static string BrowserExecutable(bool isEdge) {
            string suffix = isEdge ? @"Microsoft\Edge\Application\msedge.exe" : @"Google\Chrome\Application\chrome.exe";
            foreach (var root in new[] { Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) }) {
                string file = Path.Combine(root, suffix); if (File.Exists(file)) return file;
            }
            return null;
        }
        void Prepare(object sender, EventArgs args) {
            install.Enabled = false;
            try {
                var result = InstallCore.Install(Program.Package(), target.Text, Program.BackupPath());
                target.Text = result.Target;
                bool copied = true; try { Clipboard.SetText(result.Target); } catch { copied = false; }
                string browser = BrowserExecutable(edge.Checked);
                string page = edge.Checked ? "edge://extensions/" : "chrome://extensions/";
                if (browser != null) Process.Start(new ProcessStartInfo(browser, page) { UseShellExecute = true });
                else MessageBox.Show(T("未找到所选浏览器。请自行打开：", "Selected browser was not found. Open: ") + page);
                status.Text = T("插件文件已就绪；请在浏览器中确认加载。", "Files are ready. Confirm loading in your browser.") + (copied ? T("\n目录已复制到剪贴板。", "\nThe folder path was copied to the clipboard.") : "") + (result.Updated ? T("\n旧版文件备份：", "\nPrevious files backed up: ") + result.Backup : "");
                Process.Start(new ProcessStartInfo("explorer.exe", "\"" + result.Target + "\"") { UseShellExecute = true });
            } catch (Exception error) { status.Text = error.Message; MessageBox.Show(error.Message, Text, MessageBoxButtons.OK, MessageBoxIcon.Error); }
            finally { install.Enabled = true; }
        }
    }
}
