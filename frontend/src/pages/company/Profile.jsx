import { company } from "../../api";
import { useAuth } from "../../auth";
import { FileButton, Form, Orb, Panel } from "../../components/ui";
import { useData } from "../../data";

export default function Profile() {
  const { profile, act } = useData();
  const { user } = useAuth();
  return (
    <Panel title="Company details" className="narrow">
      <div className="who">
        <Orb name={profile.companyName} image={profile.logo} size={64} />
        <div><strong>{profile.companyName}</strong><p className="dim">{user.email}</p></div>
        <FileButton label="Change logo" accept="image/png,image/jpeg" onPick={(file) => act(() => company.uploadLogo(file), "Logo changed")} />
      </div>
      <Form
        submitLabel="Save details" values={profile}
        onSubmit={(data) => act(() => company.saveProfile(data), "Details saved")}
        fields={[
          { name: "companyName", label: "Company name", required: true },
          { name: "address", label: "Address" },
          { name: "description", label: "What the company does", type: "textarea" },
        ]}
      />
    </Panel>
  );
}
