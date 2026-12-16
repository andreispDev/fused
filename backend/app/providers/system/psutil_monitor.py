"""CPU, memory and disk use, read with psutil."""

from pathlib import Path

import psutil

from app.domain.stats import SystemStats


class PsutilSystemMonitor:
    """Implements SystemMonitor. Disk use is for the drive that holds the app's data."""

    def __init__(self, data_dir: Path) -> None:
        self._data_dir = data_dir
        self._process = psutil.Process()
        psutil.cpu_percent(interval=None)  # the first reading is always 0; start the clock now

    def snapshot(self) -> SystemStats:
        """Use since the last snapshot (CPU) and right now (memory, disk)."""
        memory = psutil.virtual_memory()
        disk = psutil.disk_usage(str(self._data_dir))
        return SystemStats(
            cpu_percent=psutil.cpu_percent(interval=None),
            memory_used=memory.total - memory.available,
            memory_total=memory.total,
            disk_used=disk.used,
            disk_total=disk.total,
            app_memory=self._process.memory_info().rss,
        )
