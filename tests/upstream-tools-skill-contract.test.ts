import { expect, test } from 'vitest'
import { readFileSync } from 'node:fs'
const read = (name: string) => readFileSync(new URL('../skills/' + name, import.meta.url), 'utf8')

test('backend retains engine-aware SQL delivery review from 8da70dc', () => {
  const text = read('ae-backend/references/data-and-scale.md')
  for (const requirement of [
    '确认目标库的引擎、版本和访问路径', '手写 SQL、迁移和关键 ORM 查询',
    '拿不到 ORM 实际发出的 SQL', '项目 SQL、表结构和数据留在本地',
    '扫描行数、关联放大、精确总数的成本及写入锁范围', '写入代价',
    '租户、权限、软删除、NULL、排序、分页和事务语义',
    '`EXPLAIN ANALYZE` 会执行语句', '标明未核实的性能假设',
    'f6ed002d03084cb39c01d1d58904d47a36f5322a', 'MySQL / InnoDB', 'PostgreSQL', 'Vitess 或 Neki',
  ]) expect(text).toContain(requirement)
  const skill = read('ae-backend/SKILL.md')
  expect(skill).toContain('[数据与规模](references/data-and-scale.md)')
  expect(skill).toContain('交付受影响的 SQL 或参数化模板')
})

test('backend retains complete request-scoped Set/Map batch assembly contract from cb0bbab', () => {
  const text = read('ae-backend/references/data-and-scale.md')
  for (const requirement of [
    '决定根记录是否入选的条件必须在分页前生效', '`Set` 去重', '按参数和数据量上限分批读取必要列',
    '`Map` 查找', '用 `List` 保留原顺序', '空页无需补查', '按实际批次核对查询次数',
    '一对多关联使用按键分组的集合', '保留原有的排序与缺失值语义', '租户、权限和软删除条件',
    '作用域限定在当前请求、页或批次', '包含租户的完整键', 'JOIN、投影、分组或分批读取',
    '循环内重复查库和反复扫描',
  ]) expect(text).toContain(requirement)
})

test('all six skills retain explicit triggering and teammate ownership guidance', () => {
  for (const skill of ['ae-backend','ae-frontend','ae-unit-test','ae-integration-test','ae-e2e-test','ae-e2e-suite']) {
    const text = read(skill + '/SKILL.md')
    expect(text).toContain('用户明确要求')
    expect(text).toContain('普通会话')
    expect(text).toContain('references/teammate.md')
    const ownership = {
      'ae-backend': ['只修改分配路径', '重叠修改先与主控协调'],
      'ae-frontend': ['只修改分配的路径', '不重复创建同职责成员'],
      'ae-unit-test': ['确认依赖与文件责任', '避免双方同时改同一文件'],
      'ae-integration-test': ['依赖完成后再运行', '环境缺失单独报告'],
      'ae-e2e-test': ['允许修改的测试路径', '发现产品缺陷交给主控分派'],
      'ae-e2e-suite': ['须由主控协调', '只添加任务实际需要的执行范围'],
    }
    for (const requirement of ownership[skill]) expect(read(skill + '/references/teammate.md')).toContain(requirement)
  }
})

test('browser copies and Spring profile copies remain identical', () => {
  const browser = read('ae-frontend/scripts/browser.mjs')
  for (const skill of ['ae-e2e-test','ae-e2e-suite','ae-spec']) expect(read(skill + '/scripts/browser.mjs')).toBe(browser)
  expect(read('ae-unit-test/scripts/spring-profile.mjs')).toBe(read('ae-integration-test/scripts/spring-profile.mjs'))
})

test('bundled lint entrypoints and assets are present', () => {
  for (const file of [
    'ae-backend/scripts/lint.mjs',
    'ae-backend/scripts/lint-java.mjs',
    'ae-backend/references/lint.md',
    'ae-backend/references/languages.md',
    'ae-frontend/scripts/lint.mjs',
    'ae-frontend/references/lint.md',
    'ae-frontend/assets/lint/eslint/eslint.config.mjs',
  ]) expect(read(file).length).toBeGreaterThan(0)
})

test('frontend guidance discovers host browser and preview capabilities before CLI fallback', () => {
  const text = read('ae-frontend/references/browser.md')
  expect(text).toContain('主代理发现并优先使用现有 DSH 宿主')
  expect(text).toContain('不猜工具名')
  expect(text).toContain('不为预览另起画板或替代宿主服务')
  expect(text).toContain('--artifacts-root')
})
