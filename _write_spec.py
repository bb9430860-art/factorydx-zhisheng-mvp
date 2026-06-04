
import json

parts = []

# Section 1
parts.append('# 至胜标识 MVP — 完整设计规格')
parts.append('')
parts.append('> 版本: v1（基于 design context v3 整合）')
parts.append('> 日期: 2026-06-03')
parts.append('> 输入来源: docs/context/ 下全部 7 份设计文档')
parts.append('> 定位: 汇总版 spec，不替代来源文档；来源文档仍是事实标准')
parts.append('')
parts.append('---')
parts.append('')

# Build complete spec as list of lines
# (Content inline in the Python script)

with open('docs/superpowers/specs/2026-06-03-zhisheng-mvp-design.md', 'w', encoding='utf-8') as f:
    f.write('test')
print('OK')
