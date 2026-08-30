import * as vscode from 'vscode';
import * as path from 'path';

export function activate(context: vscode.ExtensionContext) {
	const provider = new NPMCommandProvider();
	const treeView = vscode.window.createTreeView('npmCommands', {
		treeDataProvider: provider
	});

	context.subscriptions.push(treeView);
	context.subscriptions.push(vscode.commands.registerCommand('npmCommandRunner.executeScript', executeScript));
	provider.refresh();

	return {};
}

async function executeScript(scriptName: string) {
	const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
	if (!workspaceFolder) {
		vscode.window.showErrorMessage('Nenhum workspace aberto');
		return;
	}

	const terminal = vscode.window.createTerminal({
		name: `NPM: ${scriptName}`,
		cwd: workspaceFolder.uri.fsPath
	});
	terminal.show();
	terminal.sendText(`npm run ${scriptName}`);
}

class NPMCommandProvider implements vscode.TreeDataProvider<NPMScript | undefined> {
	private _onDidChangeTreeData: vscode.EventEmitter<NPMScript | undefined | null | void> = new vscode.EventEmitter<NPMScript | undefined | null | void>();
	public readonly onDidChangeTreeData = this._onDidChangeTreeData.event;

	refresh(): void {
		this._onDidChangeTreeData.fire();
	}

	getTreeItem(element: NPMScript): vscode.TreeItem {
		return element;
	}

	getChildren(element?: NPMScript): Thenable<(NPMScript | undefined)[]> {
		if (!element) {
			return this.getRootChildren();
		}
		return Promise.resolve([]);
	}

	private async getRootChildren(): Promise<(NPMScript | undefined)[]> {
		const workspaceFolders = vscode.workspace.workspaceFolders;
		if (!workspaceFolders || workspaceFolders.length === 0) {
			return [];
		}

		const packageJsonPath = path.join(workspaceFolders[0].uri.fsPath, 'package.json');

		try {
			const fileContent = await vscode.workspace.fs.readFile(vscode.Uri.file(packageJsonPath));
			const pkg: { scripts?: Record<string, string> } = JSON.parse(Buffer.from(fileContent).toString());

			if (!pkg.scripts) {
				return [];
			}

			return Object.entries(pkg.scripts).map(([name]) => {
				return new NPMScript(name);
			});
		} catch (e) {
			return [];
		}
	}
}

class NPMScript extends vscode.TreeItem {
	constructor(public readonly name: string) {
		super(name, vscode.TreeItemCollapsibleState.None);
		this.tooltip = `Execute: npm run ${name}`;
		this.contextValue = 'npmScript';
		this.iconPath = new vscode.ThemeIcon('terminal');
		this.command = {
			title: 'Executar Script NPM',
			command: 'npmCommandRunner.executeScript',
			arguments: [name]
		};
	}
}

export function deactivate() {}