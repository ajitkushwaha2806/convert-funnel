import { Skeleton } from "@/components/ui/skeleton";
import { TableCell, TableRow } from "@/components/ui/table";

interface LeadTableLoadingProps {
  rowCount?: number;
  columnCount?: number;
}

export function LeadTableLoading({
  rowCount = 10,
  columnCount = 8,
}: LeadTableLoadingProps) {
  return (
    <>
      {Array.from({ length: rowCount }).map((_, rowIndex) => (
        <TableRow key={`skeleton-row-${rowIndex}`} className="hover:bg-transparent">
          <TableCell className="w-10">
            <Skeleton className="h-4 w-4 rounded" />
          </TableCell>
          <TableCell>
            <div className="space-y-1.5 min-w-[200px]">
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-32" />
            </div>
          </TableCell>
          <TableCell>
            <Skeleton className="h-3.5 w-28" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-6 w-20 rounded-full" />
          </TableCell>
          <TableCell>
            <Skeleton className="h-4 w-16" />
          </TableCell>
          <TableCell>
            <div className="flex items-center gap-2">
              <Skeleton className="h-2 w-14 rounded-full" />
              <Skeleton className="h-3 w-6" />
            </div>
          </TableCell>
          {columnCount > 6 && (
            <TableCell>
              <Skeleton className="h-6 w-16 rounded-md" />
            </TableCell>
          )}
          {columnCount > 7 && (
            <TableCell>
              <div className="flex items-center gap-2">
                <Skeleton className="h-6 w-6 rounded-full" />
                <Skeleton className="h-3 w-20" />
              </div>
            </TableCell>
          )}
          {columnCount > 8 && (
            <TableCell>
              <Skeleton className="h-3.5 w-20" />
            </TableCell>
          )}
          <TableCell className="w-12 text-right">
            <Skeleton className="h-8 w-8 rounded-md ml-auto" />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
}
