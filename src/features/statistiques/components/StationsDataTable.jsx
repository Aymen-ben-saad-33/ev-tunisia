import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  columnVisibilityFeature,
  createPaginatedRowModel,
  createSortedRowModel,
  flexRender,
  rowPaginationFeature,
  rowSortingFeature,
  sortFns,
  tableFeatures,
  useTable,
} from '@tanstack/react-table';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import AccessBadge from '../../../components/AccessBadge.jsx';
import Button from '../../../components/Button.jsx';
import EmptyState from '../../../components/EmptyState.jsx';
import TypeBadge from '../../../components/TypeBadge.jsx';
import Icon from '../../../components/icons/Icon.jsx';
import { filterStations, getGovernorates } from '../../bornes/domain/filters.js';
import { formatDate, formatKw } from '../../../shared/utils/format.js';
import styles from '../../../pages/Stats.module.css';

const COLUMN_LABELS = {
  name: 'Nom',
  locality: 'Localité',
  governorate: 'Gouvernorat',
  operator: 'Opérateur',
  chargerType: 'Type',
  maxPowerKw: 'Puissance max',
  access: 'Accès',
  lastChecked: 'Dernière vérification',
};

const ACCESS_SORT_ORDER = {
  public: 1,
  public_operator_listed: 1,
  customers_only: 2,
  membership_required: 3,
  private_notice_required: 4,
};

const tableConfigFeatures = tableFeatures({
  columnVisibilityFeature,
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns,
});

function SortHeaderButton({ column, label }) {
  const sorted = column.getIsSorted();
  const iconName = sorted === 'asc'
    ? 'arrow_up'
    : sorted === 'desc'
      ? 'arrow_down'
      : 'arrow_up_down';

  return (
    <button
      type="button"
      className={styles.sortButton}
      onClick={column.getToggleSortingHandler()}
    >
      <span>{label}</span>
      <Icon name={iconName} size={14} className={sorted ? styles.sortIconActive : styles.sortIcon} />
    </button>
  );
}

/**
 * Tableau d’inventaire inspiré du DataTable de shadcn dashboard-01 (@tanstack/react-table).
 * Sur mobile (<768px), le tableau n’est pas rendu : un bouton renvoie vers /bornes.
 */
export default function StationsDataTable({ stations, isTabletOrDesktop }) {
  const [query, setQuery] = useState('');
  const [governorate, setGovernorate] = useState('all');
  const [type, setType] = useState('all');
  const [access, setAccess] = useState('all');
  const [sorting, setSorting] = useState([{ id: 'name', desc: false }]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });

  const governorates = useMemo(() => getGovernorates(stations), [stations]);

  const filteredStations = useMemo(
    () => filterStations(stations, { query, governorate, type, access }),
    [access, governorate, query, stations, type]
  );

  const hasActiveFilters = Boolean(query.trim() || governorate !== 'all' || type !== 'all' || access !== 'all');

  useEffect(() => {
    setPagination((prev) => (prev.pageIndex === 0 ? prev : { ...prev, pageIndex: 0 }));
  }, [query, governorate, type, access]);

  const resetFilters = () => {
    setQuery('');
    setGovernorate('all');
    setType('all');
    setAccess('all');
  };

  const columns = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.name} />,
        cell: ({ row }) => (
          <Link to={`/bornes/${row.original.id}`} className={styles.stationLink}>
            {row.original.name}
          </Link>
        ),
        enableHiding: false,
      },
      {
        accessorKey: 'locality',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.locality} />,
        cell: ({ row }) => row.original.locality || '—',
      },
      {
        accessorKey: 'governorate',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.governorate} />,
        cell: ({ row }) => row.original.governorate,
      },
      {
        accessorKey: 'operator',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.operator} />,
        cell: ({ row }) => (
          row.original.operator === 'Non precise (OCM)' ? 'Non précisé' : row.original.operator
        ),
      },
      {
        accessorKey: 'chargerType',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.chargerType} />,
        cell: ({ row }) => (
          <TypeBadge chargerType={row.original.chargerType} showLocationStatus={false} />
        ),
      },
      {
        accessorKey: 'maxPowerKw',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.maxPowerKw} />,
        sortingFn: (rowA, rowB) => {
          const a = rowA.original.maxPowerKw ?? -1;
          const b = rowB.original.maxPowerKw ?? -1;
          return a - b;
        },
        cell: ({ row }) => (
          <span className={styles.tabularCell}>
            {row.original.maxPowerKw != null ? formatKw(row.original.maxPowerKw) : 'Non précisée'}
          </span>
        ),
      },
      {
        accessorKey: 'access',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.access} />,
        sortingFn: (rowA, rowB) => (
          (ACCESS_SORT_ORDER[rowA.original.access] ?? 99) - (ACCESS_SORT_ORDER[rowB.original.access] ?? 99)
        ),
        cell: ({ row }) => <AccessBadge access={row.original.access} />,
      },
      {
        accessorKey: 'lastChecked',
        header: ({ column }) => <SortHeaderButton column={column} label={COLUMN_LABELS.lastChecked} />,
        cell: ({ row }) => (
          <span className={styles.tabularCell}>
            {row.original.lastChecked ? formatDate(row.original.lastChecked) : '—'}
          </span>
        ),
      },
    ],
    []
  );

  const table = useTable(
    {
      features: tableConfigFeatures,
      data: filteredStations,
      columns,
      state: {
        sorting,
        columnVisibility,
        pagination,
      },
      onSortingChange: setSorting,
      onColumnVisibilityChange: setColumnVisibility,
      onPaginationChange: setPagination,
    },
    (state) => state
  );

  if (!isTabletOrDesktop) {
    return (
      <Card className={styles.mobileInventoryCard} aria-labelledby="inventory-table-title">
        <CardHeader className={styles.cardHeading}>
          <h2 id="inventory-table-title" className={`${styles.cardTitleHeading} type-h-m`}>
            Inventaire des bornes
          </h2>
          <CardDescription className="type-body-s">
            {stations.length} stations répertoriées en Tunisie. Consultez la liste filtrable adaptée au mobile.
          </CardDescription>
        </CardHeader>
        <CardContent className={styles.mobileInventoryActions}>
          <Button as={Link} to="/bornes" variant="primary" icon="ev_station" block>
            Voir la liste des bornes
          </Button>
        </CardContent>
      </Card>
    );
  }

  const totalFiltered = filteredStations.length;
  const pageCount = Math.max(1, table.getPageCount());
  const currentPage = table.state.pagination.pageIndex;
  const pageSize = table.state.pagination.pageSize;
  const rangeStart = totalFiltered === 0 ? 0 : currentPage * pageSize + 1;
  const rangeEnd = Math.min(totalFiltered, (currentPage + 1) * pageSize);

  return (
    <Card className={styles.tableCard} aria-labelledby="inventory-table-title">
      <CardHeader className={styles.tableCardHeader}>
        <div className={styles.tableHeadingGroup}>
          <h2 id="inventory-table-title" className={`${styles.cardTitleHeading} type-h-m`}>
            Inventaire des bornes
          </h2>
          <CardDescription className="type-body-s" aria-live="polite">
            {hasActiveFilters
              ? `${totalFiltered} ${totalFiltered > 1 ? 'stations trouvées' : 'station trouvée'} sur ${stations.length}`
              : `${stations.length} stations répertoriées — cliquez sur une borne pour ouvrir sa fiche détaillée.`}
          </CardDescription>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" icon="columns" className={styles.columnsBtn}>
              Colonnes
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className={styles.columnsMenu}>
            <DropdownMenuLabel>Colonnes visibles</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {table
              .getAllColumns()
              .filter((column) => column.getCanHide())
              .map((column) => (
                <DropdownMenuCheckboxItem
                  key={column.id}
                  checked={column.getIsVisible()}
                  onCheckedChange={(value) => column.toggleVisibility(Boolean(value))}
                  className={styles.columnMenuItem}
                >
                  {COLUMN_LABELS[column.id] ?? column.id}
                </DropdownMenuCheckboxItem>
              ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>

      <CardContent className={styles.tableContent}>
        <div className={styles.tableToolbar} role="search" aria-label="Filtrer l’inventaire des bornes">
          <div className={styles.searchField}>
            <Icon name="search" size={18} className={styles.searchIcon} />
            <Input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher nom, opérateur, localité…"
              aria-label="Rechercher une borne par nom, opérateur, localité ou gouvernorat"
              className={styles.searchInput}
            />
          </div>

          <div className={styles.filterControls}>
            <Select value={governorate} onValueChange={setGovernorate}>
              <SelectTrigger className={styles.filterSelect} aria-label="Filtrer par gouvernorat">
                <SelectValue placeholder="Gouvernorat" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les gouvernorats</SelectItem>
                {governorates.map((item) => (
                  <SelectItem key={item} value={item}>{item}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={type} onValueChange={setType}>
              <SelectTrigger className={styles.filterSelect} aria-label="Filtrer par type de borne">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                <SelectItem value="AC">AC</SelectItem>
                <SelectItem value="DC">DC</SelectItem>
                <SelectItem value="MIXED">Mixte</SelectItem>
              </SelectContent>
            </Select>

            <Select value={access} onValueChange={setAccess}>
              <SelectTrigger className={styles.filterSelect} aria-label="Filtrer par condition d’accès">
                <SelectValue placeholder="Accès" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les accès</SelectItem>
                <SelectItem value="public">Accès public</SelectItem>
                <SelectItem value="clients">Réservées aux clients</SelectItem>
                <SelectItem value="restricted">Adhésion / autorisation</SelectItem>
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button variant="tertiary" onClick={resetFilters} className={styles.resetBtn}>
                Réinitialiser
              </Button>
            )}
          </div>
        </div>

        {totalFiltered === 0 ? (
          <EmptyState
            compact
            variant="no-results"
            onAction={resetFilters}
            title="Aucune borne ne correspond à ces filtres"
            message="Essayez un autre mot-clé ou réinitialisez les filtres du tableau."
          />
        ) : (
          <>
            <div className={styles.tableFrame}>
              <Table className={styles.dataTable}>
                <TableCaption className="sr-only">
                  Inventaire des bornes de recharge en Tunisie ({totalFiltered} {totalFiltered > 1 ? 'résultats' : 'résultat'})
                </TableCaption>
                <TableHeader className={styles.tableHeadRow}>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        const sorted = header.column.getIsSorted();
                        const ariaSort = sorted === 'asc'
                          ? 'ascending'
                          : sorted === 'desc'
                            ? 'descending'
                            : 'none';
                        return (
                          <TableHead key={header.id} aria-sort={ariaSort} className={styles.tableHeadCell}>
                            {header.isPlaceholder
                              ? null
                              : flexRender(header.column.columnDef.header, header.getContext())}
                          </TableHead>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows.map((row) => (
                    <TableRow key={row.id} className={styles.tableDataRow}>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id} className={styles.tableDataCell}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className={styles.paginationBar}>
              <p className={`${styles.paginationSummary} type-body-s`}>
                Affichage <strong>{rangeStart}–{rangeEnd}</strong> sur <strong>{totalFiltered}</strong>
              </p>
              <div className={styles.paginationControls}>
                <span className={`${styles.pageIndicator} type-body-s`}>
                  Page <strong>{currentPage + 1}</strong> / {pageCount}
                </span>
                <Button
                  variant="secondary"
                  icon="chevron_left"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                  className={styles.pageBtn}
                >
                  Précédent
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                  className={styles.pageBtn}
                >
                  <span className={styles.nextBtnInner}>
                    <span>Suivant</span>
                    <Icon name="chevron_right" size={18} />
                  </span>
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
