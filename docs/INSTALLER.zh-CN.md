# 下载与安装助手

版本1.13.0。Release提供固定名称的附件，以便README中的latest下载链接长期有效：

| 附件 | 用途 |
| --- | --- |
| JobFill-Setup.exe | Windows原生安装引导，内置插件ZIP |
| jobfill-extension.zip | 解压后手动加载，适用于支持解压扩展的桌面浏览器 |
| jobfill-windows.zip | 安装助手、插件ZIP和中英文说明的离线完整包 |
| SHA256SUMS.txt | 三个附件的SHA-256 |

安装助手仅准备文件、复制路径及打开浏览器安装页。浏览器最后的开发者模式/加载确认由用户操作。Edge流程见[微软文档](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)，Chrome分发限制见[官方说明](https://developer.chrome.com/docs/extensions/how-to/distribute)。

新安装使用固定目录；更新时可选择原加载目录，以保持原扩展身份和其浏览器本地资料的关联。助手检查目标目录身份，备份被替换的文件，写入失败时回滚，保留不属于安装包的文件。不会读取或改写浏览器个人资料，不更改企业策略、安全设置或开发者模式。安装助手无需管理员权限，当前未使用商业代码签名。

## 实现和验证

`installer/InstallCore.cs`负责包校验、路径边界、目标目录检查、复制验证、备份和回滚。`Setup.cs`提供中英文界面及可测试的无界面验证入口。编译使用Windows系统.NET Framework，ZIP嵌入可执行文件中，无需运行时下载组件。

15项本地检查通过：完整包验证、损坏包、错误版本、ZIP目录越界、目标路径越界、首次安装、逐文件一致性、原目录更新与备份、无关文件保留、模拟写入失败、原值回滚、新文件清理、无关目录拒绝、备份路径冲突、编译后的真实EXE验证及提取流程。测试仅使用独立临时目录，不打开或修改真实浏览器。

发布工作流先在Linux验证浏览器功能，再在Windows构建和测试安装助手；二者通过后才创建Release草稿、上传附件、公布并设置为latest。已存在的版本若属于其他提交会拒绝覆盖，避免同一版本指向不同源码。
