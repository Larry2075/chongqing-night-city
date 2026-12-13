// Optional local macOS reading for a single test renderer, in bytes.
#include <libproc.h>
#include <sys/resource.h>
#include <stdlib.h>
#include <stdio.h>

int main(int argc, char **argv) {
    if (argc != 2) return 1;
    int pid = atoi(argv[1]);
    struct rusage_info_v4 usage;
    if (pid <= 0 || proc_pid_rusage(pid, RUSAGE_INFO_V4, (rusage_info_t *)&usage)) return 1;
    printf("[%d,%llu,%llu]\n", pid, (unsigned long long)usage.ri_phys_footprint,
           (unsigned long long)usage.ri_lifetime_max_phys_footprint);
    return 0;
}
