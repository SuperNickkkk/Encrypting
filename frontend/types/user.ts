/**
 * 用户系统类型定义
 *
 * 功能：
 * - 用户档案管理
 * - 多账号支持
 * - 头像生成
 * - 家长控制
 */

// ============================================================================
// 基础类型
// ============================================================================

/**
 * 性别类型
 */
export type Gender = 'male' | 'female';

/**
 * 头像风格（疯狂动物城风格变体）
 */
export type AvatarStyle =
  | 'zootopia-cute'      // 可爱风（类似兔子朱迪）
  | 'zootopia-cool'      // 酷帅风（类似狐狸尼克）
  | 'zootopia-professional' // 专业风（类似牛局长）
  | 'zootopia-artistic'   // 艺术风（类似夏奇羊）
  | 'zootopia-sporty';    // 运动风（类似闪电）

/**
 * 疯狂动物城风格的角色特征
 */
export interface ZootopiaFeatures {
  /** 性别 */
  gender: Gender;

  /** 年龄 */
  age: number;

  /** 发色 */
  hairColor?: 'black' | 'brown' | 'blonde' | 'red' | 'gray' | 'other';

  /** 发型 */
  hairStyle?: 'short' | 'long' | 'curly' | 'ponytail' | 'bald' | 'other';

  /** 是否戴眼镜 */
  hasGlasses?: boolean;

  /** 是否戴帽子 */
  hasHat?: boolean;

  /** 肤色（简化版） */
  skinTone?: 'fair' | 'medium' | 'dark';

  /** 表情特征 */
  expression?: 'friendly' | 'confident' | 'shy' | 'energetic' | 'calm';

  /** 配饰 */
  accessories?: string[];
}

// ============================================================================
// 用户档案类型
// ============================================================================

/**
 * 用户档案
 */
export interface UserProfile {
  /** 用户ID（自动生成） */
  id: string;

  /** 用户名 */
  username: string;

  /** 性别 */
  gender: Gender;

  /** 年龄 */
  age: number;

  /** 喜好（可选） */
  preferences?: string[];

  /** 卡通头像（Base64编码） */
  avatar?: string;

  /** 头像选项（最多3个，用户可以切换） */
  avatarOptions?: string[];

  /** 头像风格 */
  avatarStyle?: AvatarStyle;

  /** 用于生成头像的特征（保存以便重新生成） */
  avatarFeatures?: ZootopiaFeatures;

  /** 头像是否正在生成中 */
  isAvatarGenerating?: boolean;

  /** onboarding 后台生成中（用于抑制 Settings 按钮等特定场景） */
  _isOnboardingBackgroundGenerating?: boolean;

  /** 创建时间 */
  createdAt: string;

  /** 最后更新时间 */
  updatedAt: string;

  /** 家长模式PIN码（4位数字） */
  parentPin?: string;

  /** 标记头像存储在 IndexedDB 中 */
  _avatarInIndexedDB?: boolean;

  /** 缓存的云端 URL（用于跨设备同步） */
  _cloudAvatarUrl?: string;

  /** 上次同步时间戳 */
  _lastSyncTime?: number;
}

// ============================================================================
// Store 类型
// ============================================================================

/**
 * 用户Store状态和操作
 */
export interface UserStore {
  // ========== 状态 ==========

  /** 当前登录的用户 */
  currentUser: UserProfile | null;

  /** 所有用户（支持多账号） */
  users: UserProfile[];

  /** 是否首次使用（需要创建账号） */
  isFirstTime: boolean;

  /** store 是否已从 localStorage 完成 hydration */
  _hasHydrated: boolean;

  // ========== Actions ==========

  /**
   * 创建新用户
   * @param profile 用户档案（不包含id、createdAt、updatedAt）
   * @returns 创建的用户完整档案
   */
  createUser: (profile: Omit<UserProfile, 'id' | 'createdAt' | 'updatedAt'>) => UserProfile;

  /**
   * 更新用户信息
   * @param id 用户ID
   * @param updates 要更新的字段
   */
  updateUser: (id: string, updates: Partial<UserProfile>) => void;

  /**
   * 删除用户
   * @param id 用户ID
   */
  deleteUser: (id: string) => void;

  /**
   * 切换当前用户
   * @param id 用户ID
   */
  setCurrentUser: (id: string) => void;

  /**
   * 退出当前用户
   */
  logout: () => void;

  /**
   * 生成AI头像
   * @param userId 用户ID
   * @param photoDataUrl 真实照片（可选）
   * @param features 用户特征
   * @param style 头像风格
   * @param preferences 用户兴趣爱好（可选）
   * @returns 生成的头像Base64
   */
  generateAvatar: (
    userId: string,
    photoDataUrl: string | undefined,
    features: ZootopiaFeatures,
    style: AvatarStyle,
    preferences?: string[]
  ) => Promise<string>;

  /**
   * 更新用户头像
   * @param userId 用户ID
   * @param avatar Base64头像
   * @param features 使用的特征（保存以便重新生成）
   */
  updateAvatar: (
    userId: string,
    avatar: string,
    features?: ZootopiaFeatures
  ) => void;

  /**
   * 导出用户数据（JSON格式）
   * @param id 用户ID
   * @returns JSON字符串
   */
  exportUserData: (id: string) => string;

  /**
   * 导入用户数据
   * @param jsonData JSON字符串
   */
  importUserData: (jsonData: string) => void;

  /**
   * 清空所有数据（危险操作，需要家长PIN）
   */
  clearAllData: () => void;

  /**
   * 设置家长PIN码
   * @param pin 4位数字PIN码
   */
  setParentPin: (pin: string) => void;

  /**
   * 验证家长PIN码
   * @param pin PIN码
   * @returns 是否正确
   */
  verifyParentPin: (pin: string) => boolean;
}

// ============================================================================
// 头像生成相关类型
// ============================================================================

/**
 * 头像生成请求
 */
export interface AvatarGenerationRequest {
  /** 真实照片（用于参考，可选） */
  photoDataUrl?: string;

  /** 用户特征 */
  features: ZootopiaFeatures;

  /** 头像风格 */
  style: AvatarStyle;

  /** 用户兴趣爱好（用于个性化头像元素） */
  preferences?: string[];
}

/**
 * 头像生成结果
 */
export interface AvatarGenerationResult {
  /** 生成的头像（Base64） */
  avatar: string;

  /** 使用的提示词（调试用） */
  prompt?: string;

  /** 是否使用了降级方案 */
  isFallback?: boolean;
}

// ============================================================================
// 家长模式类型
// ============================================================================

/**
 * 家长控制功能
 */
export interface ParentControls {
  /** 设置PIN码 */
  setPin: (pin: string) => void;

  /** 验证PIN码 */
  verifyPin: (pin: string) => boolean;

  /** 导出所有数据 */
  exportAllData: () => string;

  /** 导入数据 */
  importData: (jsonData: string) => void;

  /** 删除指定账号 */
  deleteAccount: (userId: string) => void;

  /** 清空所有数据 */
  clearAll: () => void;
}

// ============================================================================
// 引导流程类型
// ============================================================================

/**
 * 引导步骤
 */
export type OnboardingStep =
  | 'welcome'       // 欢迎页
  | 'profile'       // 填写资料
  | 'photo'         // 拍摄照片
  | 'features'      // 选择特征
  | 'style'         // 选择风格
  | 'generating'    // 生成中
  | 'preview'       // 预览确认
  | 'complete';     // 完成

/**
 * 引导状态
 */
export interface OnboardingState {
  /** 当前步骤 */
  currentStep: OnboardingStep;

  /** 用户资料（临时） */
  profileData: Partial<UserProfile>;

  /** 照片数据（临时） */
  photoData?: string;

  /** 特征数据（临时） */
  features?: ZootopiaFeatures;

  /** 选择的风格 */
  selectedStyle?: AvatarStyle;

  /** 生成的头像（临时） */
  generatedAvatar?: string;
}
