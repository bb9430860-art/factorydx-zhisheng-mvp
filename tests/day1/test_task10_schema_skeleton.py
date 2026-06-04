import subprocess
from pathlib import Path


def test_schema_skeleton_file_created_and_valid():
    schema = Path('packages/database/prisma/schema.prisma')
    assert schema.exists(), 'schema.prisma missing'
    content = schema.read_text(encoding='utf-8')
    assert 'generator client' in content
    assert 'datasource db' in content

    assert 'postgresql' in content
    assert 'DATABASE_URL' in content
