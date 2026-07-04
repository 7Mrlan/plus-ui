import { getDicts } from '@/api/system/dict/data';
import type { DictDataVO } from '@/api/system/dict/data/types';
import { useDictStore } from '@/store/modules/dict';

/** 字典类型到进行中请求的映射，同一页面多个组件同时请求同一字典时复用网络结果。 */
const pendingRequests = new Map<string, Promise<DictDataOption[]>>();

/**
 * 将后端字典回显样式转换为 Element Plus Tag 支持的类型，默认样式交给组件自行渲染。
 */
const normalizeDictTagType = (listClass: DictDataVO['listClass']): ElTagType | undefined => {
  if (!listClass || listClass === 'default') {
    return undefined;
  }
  return listClass;
};

/**
 * 从缓存或后端加载字典选项，并合并进行中的重复请求。
 */
export const useDict = (...args: string[]): { [key: string]: DictDataOption[] } => {
  const res = reactive<{ [key: string]: DictDataOption[] }>({});

  args.forEach(async dictType => {
    res[dictType] = [];
    const dicts = useDictStore().getDict(dictType);
    if (dicts) {
      res[dictType] = dicts;
    } else {
      if (!pendingRequests.has(dictType)) {
        const request = getDicts(dictType)
          .then(resp => {
            const data = resp.data.map(
              (p): DictDataOption => ({
                label: p.dictLabel,
                value: p.dictValue,
                elTagType: normalizeDictTagType(p.listClass),
                elTagClass: p.cssClass
              })
            );
            useDictStore().setDict(dictType, data);
            return data;
          })
          .finally(() => pendingRequests.delete(dictType));
        pendingRequests.set(dictType, request);
      }
      res[dictType] = await pendingRequests.get(dictType)!;
    }
  });
  return res;
};
