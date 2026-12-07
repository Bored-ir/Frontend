import { useState } from 'react';

import { Badge } from '../../../shared/ui/primitives/Badge';
import { Button } from '../../../shared/ui/primitives/Button';
import { SelectField } from '../../../shared/ui/primitives/Input';
import { XIcon } from '../../../shared/ui/primitives/icons';

import { availableSkills } from '../lib/skills';
import { useProfileText } from './profile-language';

type SkillsFieldProps = {
  skills: string[];
  onChange: (skills: string[]) => void;
};

export function SkillsField({ skills, onChange }: SkillsFieldProps) {
  const t = useProfileText();
  const [skillToAdd, setSkillToAdd] = useState('');
  const skillOptions = [
    { value: '', label: t('Select a skill to add') },
    ...availableSkills.map((skill) => ({ value: skill, label: skill })),
  ];
  const availableOptions = skillOptions.filter(
    (option) => !option.value || !skills.includes(option.value),
  );
  const hasAvailableSkills = availableOptions.length > 1;

  function addSkill(skill: string) {
    if (!skill || skills.includes(skill)) return;
    onChange([...skills, skill]);
    setSkillToAdd('');
  }

  function removeSkill(skillToRemove: string) {
    onChange(skills.filter((skill) => skill !== skillToRemove));
  }

  return (
    <div className="grid h-40 min-h-0 grid-rows-[auto_minmax(0,1fr)] gap-2 sm:h-full">
      <SelectField
        surface="glass"
        value={skillToAdd}
        options={availableOptions.map((option) => ({
          ...option,
          label: option.value ? option.label : t('Select a skill to add'),
        }))}
        label={t('Skills')}
        onValueChange={addSkill}
        disabled={!hasAvailableSkills}
        containerClassName="max-w-none [&>div]:w-full [&>div]:max-w-none"
      />

      <div className="relative min-h-0">
        {skills.length ? (
          <ul
            className="absolute inset-0 flex flex-wrap content-start gap-2 overflow-y-auto overscroll-contain"
            aria-label={t('Selected skills')}
          >
            {skills.map((skill) => (
              <li key={skill} className="inline-flex items-center gap-1">
                <Badge tone="primary">{skill}</Badge>
                <Button
                  type="button"
                  variant="ghost"
                  surface="glass"
                  size="icon"
                  className="!size-6"
                  aria-label={t('Remove {name}', { name: skill })}
                  onClick={() => removeSkill(skill)}
                >
                  <XIcon className="size-3" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="absolute inset-0 overflow-y-auto text-xs text-text-muted">
            {t('No skills selected yet.')}
          </p>
        )}
      </div>
    </div>
  );
}
