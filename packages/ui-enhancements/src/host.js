import z from '@deepseek-ai/schemastery';

export const Config = z.object({
  workspaceRecency: z.boolean().default(true).volatile().description('Sort project folders by latest session activity with Last updated / 按最新会话活动排序项目文件夹'),
  workspaceCollapse: z.boolean().default(true).volatile().description('Collapse or expand the entire workspace list / 折叠整个工作区列表'),
  typographySessions: z.boolean().default(true).volatile().description('System UI typography for sidebar titles and Command + 1/2/3 navigation'),
  projectSubtitles: z.boolean().default(true).volatile().description('Show the project as a second line under each session title / 项目名显示在会话标题下方'),
  pinnedSessions: z.boolean().default(true).volatile().description('Show pinned sessions above all workspaces / 在所有工作区上方显示置顶会话'),
  completedSessions: z.boolean().default(true).volatile().description('Larger orange unread-completion dot / 放大完成未读标记并显示为橙色'),
  runningSessions: z.boolean().default(true).volatile().description('Show a four-bar ByteDance-colored equalizer for running sidebar sessions / 侧栏运行态微型均衡器'),
  sidebarGlass: z.boolean().default(true).volatile().description('Reveal native macOS sidebar vibrancy'),
  fileTooltips: z.boolean().default(true).volatile().description('Show local file paths on hover'),
  closePriority: z.boolean().default(true).volatile().description('Close the right sidebar page before the desktop window'),
  sidechatShortcut: z.boolean().default(true).volatile().description('Command + Option + S opens Side Chat when available'),
});

export function apply() {}
