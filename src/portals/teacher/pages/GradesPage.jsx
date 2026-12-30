import ClassPicker from '../components/picker'
import Performance from './class/Performance'

export default function GradesPage() {
  return <ClassPicker tab="performance">{(cls) => <Performance cls={cls} />}</ClassPicker>
}
