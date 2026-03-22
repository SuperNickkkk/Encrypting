/**
 * 单词上传相关类型定义
 */

/**
 * 上传方式
 */
export type UploadMethod = 'template' | 'json';

/**
 * 单词输入数据（用于表单输入）
 */
export interface WordInput {
  /** 单词文本 */
  word: string;
  /** 音标 */
  ipa: string;
  /** 中文释义 */
  chinese: string;
  /** 例句 */
  example: string;
  /** 难度等级 */
  difficultyLevel: 1 | 2 | 3;
}

/**
 * 单词单元
 * 用于管理一组相关的单词（如课程、章节等）
 */
export interface WordUnit {
  /** 唯一标识符 */
  id: string;
  /** 单元名称 */
  name: string;
  /** 单元描述（可选） */
  description?: string;
  /** 包含的单词ID列表 */
  wordIds: string[];
  /** 创建时间（ISO 8601） */
  createdAt: string;
  /** 上传方式 */
  uploadMethod: UploadMethod;
  /** 上传者ID */
  uploadedBy: string;
  /** 单元中的单词数量 */
  wordCount: number;
  /** 单元状态 */
  status: 'active' | 'archived';
  /** 单元分类（可选） */
  categoryId?: string;
}

/**
 * 上传历史记录
 */
export interface UploadHistory {
  /** 唯一标识符 */
  id: string;
  /** 单元ID */
  unitId: string;
  /** 单元名称 */
  unitName: string;
  /** 上传时间 */
  timestamp: string;
  /** 单词数量 */
  wordCount: number;
  /** 上传方式 */
  method: UploadMethod;
  /** 上传者ID */
  userId: string;
}

/**
 * 上传请求
 */
export interface UploadRequest {
  /** 现有单元ID（追加到现有单元时使用） */
  unitId?: string;
  /** 新单元名称（创建新单元时使用） */
  unitName?: string;
  /** 单元描述（可选，创建新单元时使用） */
  unitDescription?: string;
  /** 上传方式 */
  method: UploadMethod;
  /** 单词列表 */
  words: WordInput[];
  /** 分类ID（可选） */
  categoryId?: string;
}

/**
 * 上传响应
 */
export interface UploadResponse {
  /** 是否成功 */
  success: boolean;
  /** 单元ID */
  unitId?: string;
  /** 添加的单词数量 */
  wordCount?: number;
  /** 单元中的总单词数（追加模式） */
  totalWords?: number;
  /** 上传模式：create（创建新单元）或 append（追加到现有单元） */
  mode?: 'create' | 'append';
  /** 错误信息 */
  error?: string;
  /** 被拒绝的单词（如重复等） */
  rejectedWords?: Array<{
    word: string;
    reason: string;
  }>;
}

/**
 * 模板数据格式
 * 用于 JSON 导入的标准格式
 */
export interface WordImportTemplate {
  /** 单元名称 */
  unitName: string;
  /** 单元描述 */
  description?: string;
  /** 分类ID（可选） */
  categoryId?: string;
  /** 单词列表 */
  words: WordInput[];
}

/**
 * 单元统计信息
 */
export interface UnitStats {
  /** 单元ID */
  unitId: string;
  /** 总单词数 */
  totalWords: number;
  /** 已掌握单词数 */
  masteredWords: number;
  /** 学习中单词数 */
  learningWords: number;
  /** 未开始单词数 */
  notStartedWords: number;
  /** 平均练习次数 */
  averageAttempts: number;
  /** 最后练习时间 */
  lastPracticed?: string;
}
