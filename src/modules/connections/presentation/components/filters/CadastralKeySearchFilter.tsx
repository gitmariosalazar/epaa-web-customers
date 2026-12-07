import React from 'react';
import '../../styles/ConnectionsFilters.css';
import { Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/presentation/components/Button/Button';
import { Input } from '@/shared/presentation/components/Input/Input';
import { HiChartPie } from 'react-icons/hi';

export interface CadastralKeySearchFilterProps {
  value: string;
  onChange: (value: string) => void;
  onFetch: () => void;
  isLoading: boolean;
  label?: string;
  placeholder?: string;
}

/**
 * Reusable, ISP-compliant filter bar for tabs that query by optional
 * cadastral key and require an explicit click on "Consultar".
 */
export const CadastralKeySearchFilter: React.FC<
  CadastralKeySearchFilterProps
> = ({
  value,
  onChange,
  onFetch,
  isLoading,
  label = 'Clave Catastral',
  placeholder = 'Ej: 14-293 (Opcional)'
}) => {
  const { t } = useTranslation();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      onFetch();
    }
  };

  return (
    <div className="conn-filters">
      <div className="conn-filter-group">
        <label className="conn-filter-label">{label}</label>
        <Input
          type="text"
          size="compact"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          leftIcon={<HiChartPie size={18} />}
        />
      </div>

      <div className="conn-filter-group conn-filter-group--btn">
        <Button
          variant="outline"
          size="compact"
          onClick={onFetch}
          disabled={isLoading}
          isLoading={isLoading}
          leftIcon={<Search size={16} />}
        >
          {t('common.consult', 'Consultar')}
        </Button>
      </div>
    </div>
  );
};
